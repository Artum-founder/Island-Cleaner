import { useState } from "react";
import { Link } from "wouter";
import { getGetLeaderboardQueryKey, useGetLeaderboard, type GetLeaderboardParams } from "@workspace/api-client-react";
import { Globe, MapPin, Medal, Trophy, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { buttonClass } from "@/components/ui/Button";
import { Avatar } from "@/components/Avatar";
import { EmptyState, ErrorState, PageBody, PageTitle, SignUpPrompt, SkeletonList } from "@/components/States";
import { useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { countryName } from "@/lib/countries";

type Tab = "global" | "country" | "city" | "team";
const TABS: { id: Tab; label: string }[] = [
  { id: "global", label: "World" },
  { id: "country", label: "My country" },
  { id: "city", label: "My city" },
  { id: "team", label: "My team" },
];
const MEDALS = ["text-yellow-500", "text-slate-400", "text-amber-700"];

export default function LeaderboardPage() {
  const [tab, setTab] = useState<Tab>("global");
  const { isDemoMode, demoUser } = useDemo();
  const { data: profile } = useMyProfile();
  const country = profile?.countryCode ?? undefined;
  const city = profile?.city ?? undefined;
  const teamId = profile?.teamId ?? undefined;

  const params: GetLeaderboardParams = {
    type: tab,
    limit: 50,
    ...(tab === "country" || tab === "city" ? { countryCode: country } : {}),
    ...(tab === "city" ? { city } : {}),
    ...(tab === "team" ? { teamId } : {}),
  };
  const available =
    tab === "global" || (!isDemoMode && (tab === "country" ? !!country : tab === "city" ? !!country && !!city : !!teamId));

  const { data, isLoading, isError, error, refetch } = useGetLeaderboard(params, {
    query: { enabled: available, queryKey: getGetLeaderboardQueryKey(params) },
  });

  const me = isDemoMode ? demoUser : profile;
  const place =
    tab === "country" ? countryName(country) : tab === "city" ? city : tab === "team" ? profile?.teamName : "Everyone, everywhere";
  const myRank = data?.find((e) => e.userId === profile?.id)?.rank;

  return (
    <PageBody>
      <PageTitle icon={Trophy} title="Rankings" />

      <div className="grid grid-cols-4 gap-0.5 bg-muted p-1 rounded-2xl mb-5" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} data-testid={`tab-${t.id}`} onClick={() => setTab(t.id)}
            className={`min-h-11 px-0.5 rounded-xl font-bold text-[13px] leading-tight ${tab === t.id ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {me && (
        <Card className="mb-5 p-4 bg-gradient-to-r from-primary/10 to-card border-primary/20 flex items-center gap-3">
          <Avatar src={me.profileImageUrl} name={me.displayName || me.username} size={48} />
          <div className="flex-1 min-w-0">
            <p className="font-black truncate">{me.displayName || me.username || "You"}</p>
            <p className="text-sm text-muted-foreground">Level {me.level}{myRank ? `, ranked #${myRank} here` : ""}</p>
          </div>
          <p className="font-display font-black text-green-700 text-xl shrink-0">{me.xp.toLocaleString()} XP</p>
        </Card>
      )}

      {!available ? (
        isDemoMode ? (
          <SignUpPrompt title="See how you rank locally" next="/leaderboard">Create an account to compare with your country, city and team.</SignUpPrompt>
        ) : tab === "team" ? (
          <EmptyState icon={Users} title="You are not on a team yet" action={<Link href="/teams" className={buttonClass()}>Browse teams</Link>}>
            Join one or start your own to see how you compare.
          </EmptyState>
        ) : (
          <EmptyState icon={MapPin} title="Tell us where you are" action={<Link href="/profile" className={buttonClass()}>Set my city</Link>}>
            Add your country and city in your profile to see this ranking.
          </EmptyState>
        )
      ) : (
        <>
          <h2 className="font-display font-extrabold text-lg mb-3 truncate">{place}</h2>
          {isLoading ? <SkeletonList rows={6} height="h-[72px]" /> : isError ? <ErrorState message={error.message} onRetry={() => refetch()} /> : !data?.length ? (
            <EmptyState icon={Globe} title="Nobody here yet">Report or clean a spot to take first place.</EmptyState>
          ) : (
            <ol className="bg-card rounded-3xl border border-border overflow-hidden divide-y divide-border">
              {data.map((entry) => {
                const mine = entry.userId === profile?.id;
                return (
                  <li key={entry.userId} data-testid={`row-rank-${entry.rank}`} className={`flex items-center gap-3 px-3 py-3 ${mine ? "bg-primary/10" : ""}`}>
                    <span className="w-9 text-center font-display font-black shrink-0">
                      {entry.rank <= 3 ? <Medal size={28} className={`mx-auto ${MEDALS[entry.rank - 1]}`} aria-label={`Rank ${entry.rank}`} /> : <span className="text-muted-foreground">{entry.rank}</span>}
                    </span>
                    <Avatar src={entry.profileImageUrl} name={entry.displayName || entry.username} size={44} />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold truncate">{entry.displayName || entry.username || "Cleaner"}{mine && " (you)"}</p>
                      <p className="text-xs text-muted-foreground truncate">Level {entry.level}{entry.teamName && `, ${entry.teamName}`}</p>
                    </div>
                    <span className="text-right shrink-0">
                      <span className="font-display font-black text-green-700 text-lg block leading-none">{entry.xp.toLocaleString()}</span>
                      <span className="text-xs text-muted-foreground font-bold">XP</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </>
      )}
    </PageBody>
  );
}
