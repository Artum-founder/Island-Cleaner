import { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  useGetImpactStats, useListPartners, useListTrashSpots, type PartnerType,
} from "@workspace/api-client-react";
import { ArrowUpRight, Building2, Camera, ExternalLink, MapPinned, Megaphone, QrCode, Sparkles } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/Button";
import { EmptyState, ErrorState, SkeletonList } from "@/components/States";
import { useAuth } from "@/contexts/AuthContext";
import { useDemo } from "@/contexts/DemoContext";
import { countryName } from "@/lib/countries";
import { osmLink } from "@/lib/geo";
import { PARTNER_TYPES, safeUrl, siteName } from "@/lib/partners";
import { setNextPath } from "@/lib/storage";
import { getImageUrl } from "@/lib/utils";

const TYPES: PartnerType[] = ["waste_collector", "recycler", "environment_org", "school", "government"];
const FILTER_LABELS: Partial<Record<PartnerType, string>> = {
  waste_collector: "Trash collectors",
  recycler: "Recyclers",
  environment_org: "Environmental groups",
  school: "Schools",
  government: "Local government",
};
const PAGE = 8;

function RegisterButton({ className = "" }: { className?: string }) {
  const { isAuthenticated, login } = useAuth();
  const { isDemoMode } = useDemo();
  if (isAuthenticated && !isDemoMode) {
    return <Link href="/partner" data-testid="link-register" className={buttonClass("primary", "lg", className)}>Register your organisation</Link>;
  }
  return (
    <Button size="lg" className={className} data-testid="button-register" onClick={() => { setNextPath("/partner"); login(); }}>
      Register your organisation
    </Button>
  );
}

export default function EnvironmentPage() {
  const stats = useGetImpactStats();
  const partners = useListPartners();
  const spots = useListTrashSpots({ status: "active" });
  const [type, setType] = useState<PartnerType | "all">("all");
  const [limit, setLimit] = useState(PAGE);

  const orgs = useMemo(() => (partners.data ?? []).filter((p) => TYPES.includes(p.type)), [partners.data]);
  const shownOrgs = type === "all" ? orgs : orgs.filter((p) => p.type === type);
  const urgent = useMemo(
    () => (spots.data ?? []).filter((s) => s.severity === "high").sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [spots.data],
  );

  return (
    <div className="h-full overflow-y-auto overflow-x-hidden overscroll-contain">
      <header className="relative overflow-hidden bg-emerald-950 text-white">
        <img src={`${import.meta.env.BASE_URL}images/hero-bg.webp`} alt="" className="absolute inset-0 w-full h-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-t from-emerald-950 via-emerald-950/50 to-emerald-950/20" />
        <div className="relative max-w-5xl mx-auto px-5 pt-14 pb-10 md:pt-24 md:pb-16">
          <h1 className="text-[2.6rem] md:text-7xl font-display font-black leading-[1.02] max-w-[14ch]">See where the trash is. Go and get it.</h1>
          <p className="text-white/85 text-lg mt-4 mb-7 max-w-[46ch] leading-relaxed">
            For trash collectors, recycling companies, environmental organisations, schools and local government. People photograph and pin litter; you get a live map of what needs doing.
          </p>
          <RegisterButton className="w-full sm:w-auto" />
        </div>
      </header>

      {!stats.isError && (
        <section aria-label="Live numbers" className="bg-emerald-900 text-white">
          <dl className="max-w-5xl mx-auto px-5 py-6 grid grid-cols-3 md:grid-cols-6 gap-y-6 gap-x-3">
            {([
              ["Open spots", stats.data?.openSpots],
              ["Spots cleaned", stats.data?.cleanedSpots],
              ["Verified cleanups", stats.data?.verifiedCleanups],
              ["People", stats.data?.players],
              ["Organisations", stats.data?.partners],
              ["Countries", stats.data?.countries],
            ] as const).map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="text-xs text-white/75 font-medium mt-1 leading-tight">{label}</dt>
                <dd className="text-3xl font-display font-black leading-none" data-testid={`stat-${label.toLowerCase().replace(/ /g, "-")}`}>
                  {value === undefined ? <span className="block w-12 h-8 rounded-lg bg-white/15 animate-pulse" /> : value.toLocaleString()}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="max-w-5xl mx-auto px-5 py-12 md:py-16 md:grid md:grid-cols-[1fr_1.4fr] md:gap-14">
        <h2 className="text-3xl md:text-4xl font-display font-black leading-tight mb-6">What you get when you join</h2>
        <ul className="divide-y divide-border">
          {[
            { icon: MapPinned, title: "Photo, pin and priority", text: "Every report has all three, so a crew knows what to bring and where to stop." },
            { icon: QrCode, title: "Your own QR code and poster", text: "Put it at a school gate, depot or town hall. You see how many people joined through it and what they earned." },
            { icon: Sparkles, title: "Members under your name", text: "Students, staff or volunteers ask to join your organisation and you approve them." },
            { icon: Megaphone, title: "A place in this directory", text: "People nearby can find you, with a link to your website." },
          ].map((b) => (
            <li key={b.title} className="flex gap-4 py-4 first:pt-0">
              <b.icon size={26} className="text-primary shrink-0 mt-0.5" />
              <div><h3 className="font-bold text-lg leading-tight">{b.title}</h3><p className="text-muted-foreground mt-1 leading-relaxed">{b.text}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-red-50 border-y border-red-100">
        <div className="max-w-5xl mx-auto px-5 py-12">
          <h2 className="text-3xl font-display font-black">High priority, still open</h2>
          <p className="text-muted-foreground mt-1.5 mb-6">Reported by the community, newest first. Open one in OpenStreetMap for directions.</p>
          {spots.isLoading ? <SkeletonList rows={3} /> : spots.isError ? <ErrorState message={spots.error.message} onRetry={() => spots.refetch()} /> : !urgent.length ? (
            <EmptyState icon={Camera} title="No high-priority spots open">New ones appear here as soon as someone reports them.</EmptyState>
          ) : (
            <>
              <ul className="grid md:grid-cols-2 gap-3">
                {urgent.slice(0, limit).map((s) => (
                  <li key={s.id}>
                    <a href={osmLink(s.latitude, s.longitude)} target="_blank" rel="noreferrer" data-testid={`link-spot-${s.id}`} className="bg-card rounded-2xl border border-red-100 p-2.5 flex items-center gap-3">
                      <img src={getImageUrl(s.imageBeforeUrl)} alt="" loading="lazy" className="w-20 h-20 rounded-xl object-cover bg-muted shrink-0" />
                      <span className="flex-1 min-w-0">
                        <span className="font-bold block leading-snug line-clamp-2">{s.title || "Reported trash"}</span>
                        <span className="text-xs text-muted-foreground block mt-1">{new Date(s.createdAt).toLocaleDateString()}</span>
                        <span className="text-xs text-muted-foreground block tabular-nums">{s.latitude.toFixed(4)}, {s.longitude.toFixed(4)}</span>
                      </span>
                      <ArrowUpRight size={20} className="text-destructive shrink-0 mr-1" aria-label="Open in OpenStreetMap" />
                    </a>
                  </li>
                ))}
              </ul>
              {urgent.length > limit && (
                <Button variant="outline" className="w-full mt-4" data-testid="button-more-spots" onClick={() => setLimit(limit + PAGE)}>
                  Show more ({urgent.length - limit} left)
                </Button>
              )}
            </>
          )}
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-5 py-12 md:py-16">
        <h2 className="text-3xl font-display font-black mb-4">Who is already here</h2>
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-4">
          {(["all", ...TYPES] as const).map((t) => (
            <button key={t} aria-pressed={type === t} data-testid={`filter-${t}`} onClick={() => setType(t)}
              className={`min-h-11 px-4 rounded-full font-bold text-sm whitespace-nowrap border-2 ${type === t ? "bg-emerald-900 border-emerald-900 text-white" : "bg-card border-border"}`}>
              {t === "all" ? "All" : FILTER_LABELS[t]}
            </button>
          ))}
        </div>
        {partners.isLoading ? <SkeletonList rows={3} /> : partners.isError ? <ErrorState message={partners.error.message} onRetry={() => partners.refetch()} /> : !shownOrgs.length ? (
          <EmptyState icon={Building2} title={type === "all" ? "Be the first to join" : "None of these yet"}>
            Approved organisations are listed here with a link to their website.
          </EmptyState>
        ) : (
          <ul className="grid md:grid-cols-2 gap-3">
            {shownOrgs.map((p) => {
              const Icon = PARTNER_TYPES[p.type].icon;
              const url = safeUrl(p.website);
              return (
                <li key={p.id} className="bg-card rounded-2xl border border-border p-4 flex gap-3" data-testid={`card-org-${p.id}`}>
                  <span className="w-11 h-11 rounded-xl bg-primary/10 text-green-700 flex items-center justify-center shrink-0"><Icon size={22} /></span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold leading-tight break-words">{p.name}</h3>
                    <p className="text-sm text-muted-foreground">{PARTNER_TYPES[p.type].label}, {p.city}, {countryName(p.countryCode)}</p>
                    {p.description && <p className="text-sm mt-2 leading-snug line-clamp-3">{p.description}</p>}
                    {url && (
                      <a href={url} target="_blank" rel="noreferrer noopener" className="min-h-11 inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 max-w-full">
                        <span className="truncate">{siteName(p.website)}</span> <ExternalLink size={14} className="shrink-0" />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="px-5 pb-14">
        <div className="max-w-5xl mx-auto rounded-3xl bg-primary/10 border border-primary/25 p-6 md:p-10 md:flex items-center justify-between gap-10">
          <div className="mb-5 md:mb-0">
            <h2 className="text-2xl md:text-3xl font-display font-black">Put your organisation on the map</h2>
            <p className="text-muted-foreground mt-2 max-w-[50ch] leading-relaxed">
              Fill in one form with your website or social page. We check every request by hand before it goes live. Businesses with discounts or products to offer can join too.
            </p>
          </div>
          <RegisterButton className="w-full md:w-auto shrink-0" />
        </div>
      </section>
    </div>
  );
}
