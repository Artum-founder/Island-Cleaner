import { useQueryClient } from "@tanstack/react-query";
import {
  getGetMyProfileQueryKey, getListPendingCleanupsQueryKey, getListTrashSpotsQueryKey,
  useListPendingCleanups, useVerifyCleanup, type VoteBodyVote,
} from "@workspace/api-client-react";
import { Check, CheckCircle, Hourglass, ShieldCheck, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/Avatar";
import { EmptyState, ErrorState, PageBody, PageTitle, SignUpPrompt, SkeletonList } from "@/components/States";
import { useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { toast } from "@/hooks/use-toast";
import { osmLink } from "@/lib/geo";
import { getImageUrl } from "@/lib/utils";

const THRESHOLD = 3;

export default function VerifyPage() {
  const queryClient = useQueryClient();
  const { isDemoMode } = useDemo();
  const { data: profile } = useMyProfile();
  const { data, isLoading, isError, error, refetch } = useListPendingCleanups({
    query: { queryKey: getListPendingCleanupsQueryKey(), refetchInterval: 30_000 },
  });
  const { mutate, isPending, variables } = useVerifyCleanup({
    mutation: {
      onSuccess: (_res, { data: { vote } }) =>
        toast(
          vote === "confirm"
            ? { title: "Confirmed, +10 XP", description: "Thanks for checking." }
            : { title: "Dispute recorded", description: "Three disputes put the spot back on the map." },
        ),
      onError: (err) => toast({ title: "Vote not counted", description: err.message, variant: "destructive" }),
      onSettled: () => {
        for (const queryKey of [getListPendingCleanupsQueryKey(), getGetMyProfileQueryKey(), getListTrashSpotsQueryKey()]) {
          queryClient.invalidateQueries({ queryKey });
        }
      },
    },
  });

  return (
    <PageBody>
      <PageTitle icon={ShieldCheck} title="Verify">
        Compare the photos. Three confirmations pay out the cleaner's XP; three disputes reopen the spot.
      </PageTitle>
      {isDemoMode && (
        <div className="mb-6"><SignUpPrompt title="Voting needs an account" next="/verify">Create one to vote. Each confirmation earns you 10 XP.</SignUpPrompt></div>
      )}

      {isLoading ? <SkeletonList rows={2} height="h-80" /> : isError ? <ErrorState message={error.message} onRetry={() => refetch()} /> : !data?.length ? (
        <EmptyState icon={ShieldCheck} title="All caught up">No cleanups are waiting right now.</EmptyState>
      ) : (
        <ul className="space-y-5">
          {data.map((c) => {
            const mine = !!profile && c.userId === profile.id;
            const busy = isPending && variables?.cleanupId === c.id;
            const vote = (v: VoteBodyVote) => mutate({ cleanupId: c.id, data: { vote: v } });
            const cleaner = c.cleanerDisplayName || c.cleanerUsername || "A community member";
            return (
              <li key={c.id}>
                <Card className="p-0" data-testid={`card-cleanup-${c.id}`}>
                  <div className="p-4 flex items-center gap-3">
                    <Avatar src={c.cleanerProfileImageUrl} name={cleaner} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold leading-tight truncate">{c.title || "Trash spot"}</p>
                      <p className="text-sm text-muted-foreground truncate">Cleaned by {mine ? "you" : cleaner}</p>
                    </div>
                    <a href={osmLink(c.latitude, c.longitude)} target="_blank" rel="noreferrer" className="min-h-11 px-1 flex items-center text-sm font-bold text-sky-700 shrink-0">See map</a>
                  </div>
                  <div className="grid grid-cols-2 gap-0.5">
                    {([["Before", c.imageBeforeUrl], ["After", c.imageAfterUrl]] as const).map(([label, src]) => (
                      <figure key={label} className="relative bg-muted">
                        <img src={getImageUrl(src)} alt={`${label} the cleanup`} loading="lazy" className="w-full aspect-[4/5] object-cover" />
                        <figcaption className={`absolute top-2 left-2 text-white text-xs font-bold px-2.5 py-1 rounded-full ${label === "After" ? "bg-green-700" : "bg-foreground/80"}`}>{label}</figcaption>
                      </figure>
                    ))}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-1.5 mb-3" aria-label={`${c.verificationCount} of ${THRESHOLD} confirmations`}>
                      {Array.from({ length: THRESHOLD }, (_, i) => (
                        <CheckCircle key={i} size={20} className={i < c.verificationCount ? "text-primary" : "text-slate-300"} />
                      ))}
                      <span className="text-sm text-muted-foreground ml-1">{c.verificationCount} of {THRESHOLD} confirmed</span>
                    </div>
                    {mine || c.hasVoted ? (
                      <p className="min-h-12 rounded-2xl bg-muted/70 px-4 flex items-center gap-2 font-bold text-sm">
                        {mine ? <><Hourglass size={17} className="shrink-0" /> Your cleanup, waiting for others</> : <><Check size={17} className="shrink-0" /> You voted on this</>}
                      </p>
                    ) : !isDemoMode && (
                      <div className="grid grid-cols-2 gap-2">
                        <Button variant="outline" className="px-2 gap-1.5 text-destructive" disabled={busy} data-testid={`button-dispute-${c.id}`} onClick={() => vote("dispute")}><X size={18} /> Not clean</Button>
                        <Button className="px-2 gap-1.5" disabled={busy} data-testid={`button-confirm-${c.id}`} onClick={() => vote("confirm")}><Check size={18} /> It's clean</Button>
                      </div>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </PageBody>
  );
}
