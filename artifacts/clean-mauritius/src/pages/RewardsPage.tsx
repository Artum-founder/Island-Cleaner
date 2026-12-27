import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetMyProfileQueryKey, getListMyRedemptionsQueryKey, getListRewardsQueryKey,
  useListMyRedemptions, useListRewards, useRedeemReward, type Redemption, type Reward,
} from "@workspace/api-client-react";
import { Check, ChevronRight, Coffee, Coins, Gift, MapPin, Share2, Ticket } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/Sheet";
import { EmptyState, ErrorState, PageBody, PageTitle, SignUpPrompt, SkeletonList } from "@/components/States";
import { useAuth } from "@/contexts/AuthContext";
import { useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { toast } from "@/hooks/use-toast";
import { countryName } from "@/lib/countries";

function CodeSheet({ redemption, onClose }: { redemption: Redemption | null; onClose: () => void }) {
  return (
    <Sheet open={!!redemption} onClose={onClose} title="Show this to staff" description="They type it in to confirm your reward.">
      {redemption && (
        <div className="rounded-3xl bg-foreground text-white p-6 text-center">
          <p className="font-display text-[clamp(2.25rem,13vw,3.5rem)] leading-none font-black tracking-[0.12em] pl-[0.12em] py-4 select-all" data-testid="text-redemption-code">
            {redemption.code}
          </p>
          <div className="border-t-2 border-dashed border-white/25 pt-4 mt-2">
            <p className="font-bold text-lg leading-tight">{redemption.rewardTitle}</p>
            <p className="text-white/70 text-sm mt-1">{redemption.partnerName}</p>
          </div>
        </div>
      )}
    </Sheet>
  );
}

async function tellACafe() {
  const url = `${window.location.origin}${import.meta.env.BASE_URL}environment`;
  const text = "Would you like to reward people who clean up around your business? Have a look at Island Cleaner.";
  try {
    if (navigator.share) await navigator.share({ title: "Island Cleaner", text, url });
    else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast({ title: "Message copied", description: "Paste it to your favourite local place." });
    }
  } catch {
    // The person closed the share sheet
  }
}

export default function RewardsPage() {
  const queryClient = useQueryClient();
  const { isDemoMode } = useDemo();
  const { login } = useAuth();
  const { data: profile } = useMyProfile();
  const country = profile?.countryCode ?? undefined;

  const [tab, setTab] = useState<"rewards" | "codes">("rewards");
  const [worldwide, setWorldwide] = useState(false);
  const [chosen, setChosen] = useState<Reward | null>(null);
  const [code, setCode] = useState<Redemption | null>(null);

  const showWorld = worldwide || !country;
  const rewards = useListRewards(showWorld ? undefined : { countryCode: country });
  const codes = useListMyRedemptions({
    query: { enabled: !isDemoMode, queryKey: getListMyRedemptionsQueryKey() },
  });
  const redeem = useRedeemReward({
    mutation: {
      onSuccess: (r) => {
        setChosen(null);
        setCode(r);
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListMyRedemptionsQueryKey() });
      },
      onError: (err) => {
        setChosen(null);
        toast({ title: "Reward not redeemed", description: err.message, variant: "destructive" });
        queryClient.invalidateQueries({ queryKey: getListRewardsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
      },
    },
  });

  const points = profile?.points ?? 0;

  return (
    <PageBody>
      <PageTitle icon={Gift} title="Rewards" />

      {isDemoMode ? (
        <div className="mb-6">
          <SignUpPrompt title="Points need an account" next="/rewards">
            Sign up to earn real points and swap them for the rewards below.
          </SignUpPrompt>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 text-amber-950 p-5 mb-5">
          <Coins className="absolute -right-5 -bottom-6 opacity-20" size={140} />
          <p className="font-bold text-sm">Points to spend</p>
          <p className="font-display font-black text-6xl leading-none my-1.5" data-testid="text-points">{points.toLocaleString()}</p>
          <p className="text-sm font-medium max-w-[34ch]">
            Every XP is also a point. Spending points never lowers your {(profile?.xp ?? 0).toLocaleString()} XP or your level.
          </p>
        </div>
      )}

      {!isDemoMode && (
        <div className="grid grid-cols-2 gap-1 bg-muted p-1 rounded-2xl mb-5" role="tablist">
          {(["rewards", "codes"] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} data-testid={`tab-${t}`} onClick={() => setTab(t)}
              className={`min-h-11 rounded-xl font-bold text-sm ${tab === t ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
              {t === "rewards" ? "Rewards" : `My codes${codes.data?.length ? ` (${codes.data.length})` : ""}`}
            </button>
          ))}
        </div>
      )}

      {tab === "rewards" || isDemoMode ? (
        <>
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="font-display font-extrabold text-lg min-w-0 truncate">
              {showWorld ? "Worldwide" : `In ${countryName(country)}`}
            </h2>
            {country && (
              <button data-testid="button-toggle-worldwide" onClick={() => setWorldwide(!worldwide)} className="min-h-11 px-3 text-sm font-bold text-green-700 shrink-0">
                {worldwide ? "Only my country" : "Show worldwide"}
              </button>
            )}
          </div>

          {rewards.isLoading ? <SkeletonList height="h-28" /> : rewards.isError ? (
            <ErrorState message={rewards.error.message} onRetry={() => rewards.refetch()} />
          ) : !rewards.data?.length ? (
            <EmptyState
              icon={Coffee}
              title={showWorld ? "No rewards yet" : `No rewards in ${countryName(country)} yet`}
              action={<Button onClick={tellACafe} className="gap-2" data-testid="button-tell-cafe"><Share2 size={18} /> Tell a local cafe</Button>}
            >
              Know a cafe that would swap a coffee for a cleaner street? Send them this page. Your points keep adding up in the meantime.
            </EmptyState>
          ) : (
            <ul className="space-y-3">
              {rewards.data.map((r) => {
                const missing = r.pointsCost - points;
                return (
                  <li key={r.id} data-testid={`card-reward-${r.id}`} className="bg-card rounded-3xl border border-border flex overflow-hidden">
                    <div className="flex-1 min-w-0 p-4">
                      <p className="font-display font-extrabold text-lg leading-tight">{r.title}</p>
                      <p className="text-sm font-bold mt-1">{r.partnerName}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin size={13} className="shrink-0" />
                        <span className="truncate">{r.city}{showWorld && `, ${countryName(r.countryCode)}`}</span>
                      </p>
                      {r.description && <p className="text-sm text-muted-foreground mt-2 leading-snug">{r.description}</p>}
                    </div>
                    <div className="w-[108px] shrink-0 border-l-2 border-dashed border-border bg-amber-50 p-3 flex flex-col items-center justify-center text-center">
                      <span className="font-display font-black text-2xl leading-none text-amber-800">{r.pointsCost.toLocaleString()}</span>
                      <span className="text-xs font-bold text-amber-800 mb-2.5">points</span>
                      {isDemoMode ? (
                        <Button size="sm" className="w-full px-1" onClick={login}>Sign up</Button>
                      ) : missing > 0 ? (
                        <span className="text-xs font-medium text-amber-900 leading-tight">{missing.toLocaleString()} more to go</span>
                      ) : (
                        <Button size="sm" className="w-full px-1" data-testid={`button-redeem-${r.id}`} onClick={() => setChosen(r)}>Redeem</Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      ) : codes.isLoading ? <SkeletonList /> : codes.isError ? (
        <ErrorState message={codes.error.message} onRetry={() => codes.refetch()} />
      ) : !codes.data?.length ? (
        <EmptyState icon={Ticket} title="No codes yet">When you redeem a reward, its code stays here until you use it.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {codes.data.map((c) => {
            const used = c.status === "used";
            return (
              <li key={c.id}>
                <button
                  disabled={used}
                  data-testid={`button-code-${c.id}`}
                  onClick={() => setCode(c)}
                  className={`w-full rounded-3xl border p-4 flex items-center gap-3 text-left ${used ? "bg-muted/50 border-border" : "bg-card border-primary/50"}`}
                >
                  <span className="flex-1 min-w-0">
                    <span className="font-bold block leading-tight">{c.rewardTitle}</span>
                    <span className="text-sm text-muted-foreground block truncate mt-0.5">{c.partnerName}</span>
                    <span className={`font-display font-black tracking-widest block mt-1.5 ${used ? "text-muted-foreground line-through" : "text-green-700"}`}>{c.code}</span>
                  </span>
                  {used ? (
                    <span className="text-xs font-bold text-muted-foreground flex items-center gap-1 shrink-0">
                      <Check size={14} /> Used{c.usedAt ? ` ${new Date(c.usedAt).toLocaleDateString()}` : ""}
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-green-700 flex items-center shrink-0">Show <ChevronRight size={18} /></span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {!isDemoMode && (
        <Link href="/partner" className="mt-8 flex items-center gap-3 rounded-2xl p-4 bg-secondary/10 font-medium text-sm leading-snug">
          <Coffee size={22} className="text-sky-700 shrink-0" />
          <span className="flex-1">Run a cafe or shop? Offer a reward and get your own QR code.</span>
          <ChevronRight size={18} className="shrink-0" />
        </Link>
      )}

      <Sheet open={!!chosen} onClose={() => setChosen(null)} title={`Redeem ${chosen?.title ?? ""}?`} description={chosen ? `${chosen.partnerName}, ${chosen.city}` : undefined}>
        {chosen && (
          <>
            <dl className="rounded-2xl bg-muted/60 p-4 space-y-2 mb-3">
              <div className="flex justify-between"><dt>Your points</dt><dd className="font-bold">{points.toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt>This reward</dt><dd className="font-bold">-{chosen.pointsCost.toLocaleString()}</dd></div>
              <div className="flex justify-between border-t border-border pt-2 font-bold"><dt>Left over</dt><dd>{(points - chosen.pointsCost).toLocaleString()}</dd></div>
            </dl>
            <p className="text-sm text-muted-foreground mb-4">Points cannot be returned once you have your code, so check that the place is near you.</p>
            <Button className="w-full" isLoading={redeem.isPending} data-testid="button-confirm-redeem" onClick={() => redeem.mutate({ rewardId: chosen.id })}>
              Get my code
            </Button>
          </>
        )}
      </Sheet>
      <CodeSheet redemption={code} onClose={() => setCode(null)} />
    </PageBody>
  );
}
