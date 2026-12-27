import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getAdminListPartnersQueryKey, getListPartnersQueryKey, useAdminListPartners, useReviewPartner,
  type AdminPartner, type PartnerStatus, type ReviewPartnerInputStatus,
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
import { PARTNER_TYPES, safeUrl, siteName } from "@/lib/partners";

const TABS: { status: PartnerStatus; label: string }[] = [
  { status: "pending", label: "To review" },
  { status: "approved", label: "Approved" },
  { status: "rejected", label: "Rejected" },
];

export default function AdminPage() {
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
      <PageTitle icon={UserCog} title="Review requests">Open the website and check that the contact email belongs to it before you approve.</PageTitle>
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
                      Reject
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
