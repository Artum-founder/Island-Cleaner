import { useMemo, useState } from "react";
import {
  getSearchCitiesQueryKey, useSearchCities, type CityResult,
} from "@workspace/api-client-react";
import { Check, ChevronDown, Loader2, MapPin, Search } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/Sheet";
import { COUNTRIES, countryName } from "@/lib/countries";

export function CountrySelect({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return f ? COUNTRIES.filter((c) => c.name.toLowerCase().includes(f)) : COUNTRIES;
  }, [filter]);

  return (
    <>
      <button
        type="button"
        data-testid="button-choose-country"
        onClick={() => { setFilter(""); setOpen(true); }}
        className="w-full min-h-14 px-5 rounded-2xl bg-white/70 border-2 border-border flex items-center justify-between gap-3 text-left font-medium shadow-sm"
      >
        <span className={`truncate ${value ? "" : "text-muted-foreground"}`}>
          {value ? countryName(value) : "Choose your country"}
        </span>
        <ChevronDown size={20} className="text-muted-foreground shrink-0" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Your country" tall>
        <div className="sticky top-0 bg-card pb-3 z-10">
          <Input
            type="search"
            placeholder="Type to filter"
            aria-label="Filter countries"
            data-testid="input-country-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        {shown.map((c) => (
          <button
            key={c.code}
            type="button"
            data-testid={`option-country-${c.code}`}
            onClick={() => { onChange(c.code); setOpen(false); }}
            className={`w-full min-h-12 px-3 rounded-xl flex items-center justify-between gap-3 text-left font-medium ${
              c.code === value ? "bg-primary/10 text-green-800" : "hover:bg-muted"
            }`}
          >
            {c.name}
            {c.code === value && <Check size={18} className="shrink-0" />}
          </button>
        ))}
        {shown.length === 0 && <p className="text-muted-foreground text-center py-8">No country matches "{filter}".</p>}
      </Sheet>
    </>
  );
}

export function CitySearch({ countryCode, value, onChange }: {
  countryCode: string; value: CityResult | null; onChange: (city: CityResult | null) => void;
}) {
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState("");
  const params = { countryCode, q: submitted };
  const { data: results, isFetching, error, refetch } = useSearchCities(params, {
    query: {
      enabled: submitted.length >= 2 && !!countryCode,
      queryKey: getSearchCitiesQueryKey(params),
      staleTime: Infinity,
      retry: false,
    },
  });

  const search = () => {
    const q = text.trim();
    if (q.length < 2) return;
    onChange(null);
    if (q === submitted) {
      if (error) refetch();
    } else setSubmitted(q);
  };

  if (value) {
    return (
      <div className="min-h-14 pl-4 pr-2 py-2 rounded-2xl bg-primary/10 border-2 border-primary/40 flex items-center gap-3">
        <MapPin size={20} className="text-green-700 shrink-0" />
        <span className="font-bold flex-1 min-w-0 truncate" data-testid="text-selected-city">{value.name}</span>
        <button type="button" data-testid="button-change-city" onClick={() => onChange(null)} className="min-h-11 px-3 font-bold text-green-800 text-sm">
          Change
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <Input
          placeholder="City, town or village"
          aria-label="City"
          data-testid="input-city"
          enterKeyHint="search"
          autoComplete="address-level2"
          disabled={!countryCode}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
          className="flex-1 min-w-0 disabled:opacity-50"
        />
        <Button
          type="button"
          variant="secondary"
          onClick={search}
          disabled={!countryCode || text.trim().length < 2 || isFetching}
          data-testid="button-search-city"
          className="px-4 shrink-0 gap-2"
        >
          {isFetching ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />} Search
        </Button>
      </div>

      <div aria-live="polite">
        {error && !isFetching && (
          <p className="text-sm text-destructive font-medium mt-3">
            {error.message} <button type="button" onClick={() => refetch()} className="underline font-bold min-h-11 px-1">Try again</button>
          </p>
        )}
        {submitted && !isFetching && results?.length === 0 && (
          <p className="text-sm text-muted-foreground mt-3">
            Nothing found for "{submitted}" in {countryName(countryCode)}. Check the spelling, or try the nearest larger town.
          </p>
        )}
        {!isFetching && !!results?.length && (
          <div className="mt-3 rounded-2xl border-2 border-border bg-card divide-y divide-border overflow-hidden">
            {results.map((r, i) => (
              <button
                key={`${r.latitude},${r.longitude}`}
                type="button"
                data-testid={`option-city-${i}`}
                onClick={() => onChange(r)}
                className="w-full min-h-14 px-4 py-2.5 text-left hover:bg-primary/5 active:bg-primary/10"
              >
                <span className="font-bold block">{r.name}</span>
                <span className="text-xs text-muted-foreground block leading-snug">{r.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground mt-2.5">
        City search by{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap contributors</a>
      </p>
    </div>
  );
}
