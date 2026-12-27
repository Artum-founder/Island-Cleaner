import { useMemo, useState } from "react";
import { getListPartnersQueryKey, useListPartners } from "@workspace/api-client-react";
import { Check } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { ErrorState, SkeletonList } from "@/components/States";
import { PARTNER_TYPES } from "@/lib/partners";
import { countryName } from "@/lib/countries";

export function PartnerPicker({ countryCode, value, onChange }: {
  countryCode: string; value: number | null; onChange: (id: number | null) => void;
}) {
  const params = { countryCode };
  const { data, isLoading, isError, error, refetch } = useListPartners(params, {
    query: { enabled: !!countryCode, queryKey: getListPartnersQueryKey(params) },
  });
  const [filter, setFilter] = useState("");
  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return (data ?? []).filter((p) => !f || `${p.name} ${p.city}`.toLowerCase().includes(f));
  }, [data, filter]);

  if (isLoading) return <SkeletonList rows={3} height="h-16" />;
  if (isError) return <ErrorState message={error.message} onRetry={() => refetch()} />;
  if (!data?.length) {
    return (
      <p className="bg-muted/60 rounded-2xl p-4 text-sm leading-relaxed">
        No organisations in {countryName(countryCode)} have joined yet. Carry on for now; you can join one later from your profile.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {data.length > 6 && (
        <Input type="search" placeholder="Filter by name or city" aria-label="Filter organisations" value={filter} onChange={(e) => setFilter(e.target.value)} />
      )}
      {shown.map((p) => {
        const Icon = PARTNER_TYPES[p.type].icon;
        const active = value === p.id;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={active}
            data-testid={`option-partner-${p.id}`}
            onClick={() => onChange(active ? null : p.id)}
            className={`w-full min-h-16 px-4 py-3 rounded-2xl border-2 flex items-center gap-3 text-left bg-card ${active ? "border-primary" : "border-border"}`}
          >
            <Icon size={20} className="text-secondary shrink-0" />
            <span className="flex-1 min-w-0">
              <span className="font-bold block truncate">{p.name}</span>
              <span className="text-xs text-muted-foreground block truncate">{PARTNER_TYPES[p.type].label}, {p.city}</span>
            </span>
            {active && <Check size={20} className="text-primary shrink-0" />}
          </button>
        );
      })}
      {shown.length === 0 && <p className="text-sm text-muted-foreground py-3">No match for "{filter}".</p>}
    </div>
  );
}
