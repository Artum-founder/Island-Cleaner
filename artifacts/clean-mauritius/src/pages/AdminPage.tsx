import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getAdminListPartnersQueryKey, getListPartnersQueryKey, useAdminListPartners, useReviewPartner,
  useAdminListUsers, useAdminListReports, useAdminDeleteReport, useGetImpactStats,
  getAdminListUsersQueryKey, getAdminListReportsQueryKey, getListTrashSpotsQueryKey, getGetImpactStatsQueryKey,
  type AdminReport, type AdminPartner, type PartnerStatus, type ReviewPartnerInputStatus,
} from "@workspace/api-client-react";
import { ExternalLink, Inbox, Lock, Mail, UserCog } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/Sheet";
import { EmptyState, ErrorState, PageBody, PageTitle, SignUpPrompt, SkeletonList } from "@/components/States";
import { useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { toast } from "@/hooks/use-toast";
import { countryName } from "@/lib/countries";
import { getImageUrl } from "@/lib/utils";
import { PARTNER_TYPES, safeUrl, siteName } from "@/lib/partners";

const TABS: { status: PartnerStatus; label: string }[] = [
  { status: "pending", label: "To review" },
  { status: "approved", label: "Approved" },
  { status: "rejected", label: "Rejected" },
];

const SECTIONS = ["Overview", "Organisations", "People", "Reports"] as const;
type Section = (typeof SECTIONS)[number];

function Overview({ pending, open }: { pending: number; open: (s: Section) => void }) {
  const { data, isLoading, isError, error, refetch } = useGetImpactStats();
  if (isLoading) return <SkeletonList height="h-24" />;
  if (isError || !data) return <ErrorState message={error?.message ?? "Could not load"} onRetry={() => refetch()} />;
  const stats = [
    ["People", data.players], ["Countries", data.countries], ["Organisations", data.partners],
    ["Open spots", data.openSpots], ["Cleaned spots", data.cleanedSpots], ["Verified cleanups", data.verifiedCleanups],
  ] as const;
  return (
    <div className="space-y-4">
      <Button className="w-full" onClick={() => open("Organisations")}>
        {pending ? `${pending} organisation request${pending === 1 ? "" : "s"} to review` : "No requests waiting"}
      </Button>
      <div className="grid grid-cols-2 gap-3">
        {stats.map(([label, value]) => (
          <Card key={label} className="p-4">
            <p className="text-3xl font-display font-black">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

function People() {
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, error, refetch } = useAdminListUsers();
  if (isLoading) return <SkeletonList rows={5} />;
  if (isError) return <ErrorState message={error.message} onRetry={() => refetch()} />;
  const term = search.trim().toLowerCase();
  const shown = (data ?? []).filter((u) => `${u.displayName} ${u.email ?? ""} ${u.city ?? ""}`.toLowerCase().includes(term));
  return (
    <div className="space-y-3">
      <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or city"
        aria-label="Search people" className="w-full min-h-12 rounded-2xl border border-border bg-card px-4 text-base" />
      {!shown.length && <EmptyState icon={Inbox} title="No one found" />}
      {shown.map((u) => (
        <Card key={u.id} className="p-4">
          <p className="font-bold break-words">{u.displayName}</p>
          <p className="text-sm text-muted-foreground break-all">{u.email ?? "No email"}</p>
          <p className="text-sm text-muted-foreground">{[u.city, u.countryCode && countryName(u.countryCode)].filter(Boolean).join(", ") || "Sign-up not finished"}</p>
          <p className="text-sm font-bold mt-2">{u.points} points · {u.totalReports} reports · {u.totalCleanups} cleanups</p>
          {u.referredBy && <p className="text-xs text-sky-700 font-bold mt-1">Joined via {u.referredBy}</p>}
        </Card>
      ))}
    </div>
  );
}

function Reports() {
  const queryClient = useQueryClient();
  const [removing, setRemoving] = useState<AdminReport | null>(null);
  const { data, isLoading, isError, error, refetch } = useAdminListReports();
  const remove = useAdminDeleteReport({
    mutation: {
      onSuccess: () => {
        toast({ title: "Report removed" });
        setRemoving(null);
        for (const queryKey of [getAdminListReportsQueryKey(), getAdminListUsersQueryKey(), getListTrashSpotsQueryKey(), getGetImpactStatsQueryKey()]) {
          queryClient.invalidateQueries({ queryKey });
        }
      },
      onError: (err) => toast({ title: "Not removed", description: err.message, variant: "destructive" }),
    },
  });
  if (isLoading) return <SkeletonList height="h-40" />;
  if (isError) return <ErrorState message={error.message} onRetry={() => refetch()} />;
  return (
    <div className="space-y-3">
      {!data?.length && <EmptyState icon={Inbox} title="No reports yet" />}
      {data?.map((r) => (
        <Card key={r.id} className="p-4">
          <div className="grid grid-cols-2 gap-2 mb-3">
            {[r.imageBeforeUrl, r.imageAfterUrl].map((url, i) => url && (
              <img key={i} src={getImageUrl(url)} alt={i ? "After" : "Before"} loading="lazy" className="w-full h-28 object-cover rounded-xl bg-muted" />
            ))}
          </div>
          <p className="font-bold break-words">{r.title || "Trash report"}</p>
          <p className="text-sm text-muted-foreground">{r.reporterName} · {r.status.replace("_", " ")} · {new Date(r.createdAt).toLocaleDateString()}</p>
          <div className="flex items-center justify-between mt-2">
            <a href={`https://www.openstreetmap.org/?mlat=${r.latitude}&mlon=${r.longitude}#map=17/${r.latitude}/${r.longitude}`}
              target="_blank" rel="noreferrer noopener" className="min-h-11 flex items-center gap-2 text-sm font-bold text-sky-700">
              <ExternalLink size={16} /> Open map
            </a>
            <Button variant="outline" className="text-destructive" onClick={() => setRemoving(r)}>Remove</Button>
          </div>
        </Card>
      ))}
      <Sheet open={!!removing} onClose={() => setRemoving(null)} title="Remove this report?"
        description="The report and its cleanup are deleted and the points they paid are taken back. This cannot be undone.">
        <Button variant="destructive" className="w-full" isLoading={remove.isPending}
          onClick={() => removing && remove.mutate({ spotId: removing.id })}>
          Remove report
        </Button>
      </Sheet>
    </div>
  );
}

export default function AdminPage() {
  const [section, setSection] = useState<Section>("Overview");
  const queryClient = useQueryClient();
  const { isDemoMode } = useDemo();
  const { data: profile } = useMyProfile();
  const isAdmin = !!profile?.isAdmin;
  const [tab, setTab] = useState<PartnerStatus>("pending");
  const [rejecting, setRejecting] = useState<AdminPartner | null>(null);

  const { data, isLoading, isError, error, refetch } = useAdminListPartners({
    query: { enabled: isAdmin, queryKey: getAdminListPartnersQueryKey() },
  });
  const review = useReviewPartner({
    mutation: {
      onSuccess: (p) => {
        toast({ title: `${p.name} ${p.status}` });
        setRejecting(null);
        queryClient.invalidateQueries({ queryKey: getAdminListPartnersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListPartnersQueryKey() });
      },
      onError: (err) => toast({ title: "Not saved", description: err.message, variant: "destructive" }),
    },
  });
  const decide = (partnerId: number, status: ReviewPartnerInputStatus) => review.mutate({ partnerId, data: { status } });

  if (isDemoMode) {
    return <PageBody><SignUpPrompt title="Admins need an account">This page is for the Island Cleaner team.</SignUpPrompt></PageBody>;
  }
  if (!isAdmin) {
    return <PageBody><EmptyState icon={Lock} title="Admins only">This page is for the Island Cleaner team.</EmptyState></PageBody>;
  }

  const shown = (data ?? []).filter((d) => d.partner.status === tab);

  return (
    <PageBody>
      <PageTitle icon={UserCog} title="Superadmin">Manage Island Cleaner.</PageTitle>
      <div className="flex gap-2 overflow-x-auto mb-5" role="tablist">
        {SECTIONS.map((name) => (
          <button key={name} role="tab" aria-selected={section === name} onClick={() => setSection(name)}
            className={`min-h-11 px-4 rounded-full font-bold text-sm shrink-0 ${section === name ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
            {name}
          </button>
        ))}
      </div>

      {section === "Overview" && <Overview pending={(data ?? []).filter((d) => d.partner.status === "pending").length} open={setSection} />}
      {section === "People" && <People />}
      {section === "Reports" && <Reports />}

      {section === "Organisations" && (<>
      <p className="text-sm text-muted-foreground mb-3">Check the website and contact email belong together before you approve.</p>
      <div className="grid grid-cols-3 gap-1 bg-muted p-1 rounded-2xl mb-5" role="tablist">
        {TABS.map((t) => (
          <button key={t.status} role="tab" aria-selected={tab === t.status} data-testid={`tab-${t.status}`} onClick={() => setTab(t.status)}
            className={`min-h-11 rounded-xl font-bold text-sm ${tab === t.status ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
            {t.label} ({(data ?? []).filter((d) => d.partner.status === t.status).length})
          </button>
        ))}
      </div>

      {isLoading ? <SkeletonList height="h-48" /> : isError ? <ErrorState message={error.message} onRetry={() => refetch()} /> : !shown.length ? (
        <EmptyState icon={Inbox} title={tab === "pending" ? "Nothing to review" : "None here"} />
      ) : (
        <div className="space-y-4">
          {shown.map((item) => {
            const p = item.partner;
            const Icon = PARTNER_TYPES[p.type].icon;
            const url = safeUrl(p.website);
            const busy = review.isPending && review.variables?.partnerId === p.id;
            return (
              <Card key={p.id} className="p-5" data-testid={`card-partner-${p.id}`}>
                <p className="text-sm font-bold text-sky-700 flex items-center gap-1.5"><Icon size={16} /> {PARTNER_TYPES[p.type].label}</p>
                <h2 className="text-xl font-display font-black mt-1 break-words">{p.name}</h2>
                <p className="text-sm text-muted-foreground">{[p.address, p.city, countryName(p.countryCode)].filter(Boolean).join(", ")}</p>
                {p.description && <p className="text-sm mt-3 leading-relaxed break-words">{p.description}</p>}
                <div className="my-3 rounded-2xl bg-muted/60 divide-y divide-border text-sm font-bold">
                  {url && (
                    <a href={url} target="_blank" rel="noreferrer noopener" className="min-h-12 px-4 flex items-center gap-2.5 text-sky-700">
                      <ExternalLink size={16} className="shrink-0" /> <span className="truncate">{siteName(p.website)}</span>
                    </a>
                  )}
                  <a href={`mailto:${item.contactEmail}`} className="min-h-12 px-4 flex items-center gap-2.5 text-sky-700">
                    <Mail size={16} className="shrink-0" /> <span className="truncate">{item.contactEmail}</span>
                  </a>
                </div>
                <p className="text-xs text-muted-foreground mb-4">
                  Requested {item.ownerName ? `by ${item.ownerName} ` : ""}on {new Date(p.createdAt).toLocaleDateString()}
                </p>
                <div className="flex gap-2">
                  {p.status !== "rejected" && (
                    <Button variant="outline" className="flex-1 px-3 text-destructive" disabled={busy} data-testid={`button-reject-${p.id}`} onClick={() => setRejecting(item)}>
                      {p.status === "approved" ? "Suspend" : "Reject"}
                    </Button>
                  )}
                  {p.status !== "approved" && (
                    <Button className="flex-1 px-3" isLoading={busy} data-testid={`button-approve-${p.id}`} onClick={() => decide(p.id, "approved")}>Approve</Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
      </>)}

      <Sheet open={!!rejecting} onClose={() => setRejecting(null)} title={`Reject ${rejecting?.partner.name ?? ""}?`}
        description="Their QR code, rewards and directory listing will not be available. You can approve them again later.">
        <Button variant="destructive" className="w-full" isLoading={review.isPending} data-testid="button-confirm-reject"
          onClick={() => rejecting && decide(rejecting.partner.id, "rejected")}>
          Reject
        </Button>
      </Sheet>
    </PageBody>
  );
}
