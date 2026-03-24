import React, { useState } from "react";
import { useGetLeaderboard, useGetMyProfile } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useDemo } from "@/contexts/DemoContext";
import { Card } from "@/components/ui/Card";
import { Loader2, Medal, Trophy, Users } from "lucide-react";
import { getImageUrl } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";

function Avatar({ src, name, size = 40 }: { src?: string | null; name?: string | null; size?: number }) {
  const [broken, setBroken] = useState(false);
  const initials = (name ?? "?").slice(0, 2).toUpperCase();
  if (broken || !src) {
    return (
      <div
        style={{ width: size, height: size, fontSize: size * 0.38 }}
        className="rounded-full bg-gradient-to-br from-primary to-green-400 flex items-center justify-center text-white font-black shrink-0 border-2 border-white shadow-sm"
      >
        {initials}
      </div>
    );
  }
  return (
    <img
      src={getImageUrl(src)}
      alt={name ?? "Avatar"}
      onError={() => setBroken(true)}
      style={{ width: size, height: size }}
      className="rounded-full object-cover border-2 border-white shadow-sm shrink-0"
    />
  );
}

export default function LeaderboardPage() {
  const [tab, setTab] = useState<"global" | "team">("global");
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { isDemoMode, demoUser } = useDemo();

  const { data: profile } = useGetMyProfile({
    query: { enabled: isAuthenticated && !authLoading && !isDemoMode }
  } as any);

  const teamId = isDemoMode ? null : profile?.teamId ?? null;

  const { data: leaderboard, isLoading } = useGetLeaderboard({
    type: tab,
    limit: 50,
    ...(tab === "team" && teamId ? { teamId } : {}),
  } as any);

  const showNoTeamState = tab === "team" && !teamId && !isDemoMode;

  return (
    <div className="h-full overflow-y-auto overscroll-contain">
    <div className="max-w-4xl mx-auto p-4 md:p-8 w-full pb-8">
      <div className="mb-8 text-center md:text-left flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-black text-foreground flex items-center justify-center md:justify-start">
            <Trophy className="text-accent mr-3 w-8 h-8" /> Rankings
          </h1>
          <p className="text-muted-foreground mt-2 font-medium">See who is making the biggest impact.</p>
        </div>

        <div className="flex bg-muted/50 p-1.5 rounded-2xl w-full md:w-auto border border-border">
          <button
            onClick={() => setTab("global")}
            className={`flex-1 md:px-8 py-2.5 rounded-xl font-bold transition-all ${tab === "global" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            Global
          </button>
          <button
            onClick={() => setTab("team")}
            className={`flex-1 md:px-8 py-2.5 rounded-xl font-bold transition-all ${tab === "team" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            My Team
          </button>
        </div>
      </div>

      {/* My profile strip */}
      {(profile || isDemoMode) && (
        <Card className="mb-6 p-4 bg-gradient-to-r from-primary/5 to-transparent border-primary/20">
          <div className="flex items-center gap-4">
            <Avatar
              src={isDemoMode ? null : (profile as any)?.profileImageUrl}
              name={isDemoMode ? demoUser.displayName : ((profile as any)?.displayName || (profile as any)?.username)}
              size={48}
            />
            <div className="flex-1 min-w-0">
              <p className="font-black text-foreground truncate">
                {isDemoMode ? demoUser.displayName : ((profile as any)?.displayName || (profile as any)?.username || "Eco Warrior")}
              </p>
              <p className="text-xs text-muted-foreground">
                {isDemoMode
                  ? `Lv.${demoUser.level} · ${demoUser.xp.toLocaleString()} XP`
                  : `Lv.${(profile as any)?.level ?? 1} · ${((profile as any)?.xp ?? 0).toLocaleString()} XP`
                }
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Your XP</p>
              <p className="font-black text-primary text-lg">
                {isDemoMode ? demoUser.xp.toLocaleString() : ((profile as any)?.xp ?? 0).toLocaleString()}
              </p>
            </div>
          </div>
        </Card>
      )}

      {showNoTeamState ? (
        <Card className="p-12 text-center">
          <Users className="w-16 h-16 text-primary/30 mx-auto mb-4" />
          <p className="font-bold text-lg text-foreground">You are not on a team yet</p>
          <p className="text-muted-foreground mt-2 mb-6">Join or create a team to see how your group ranks against others island-wide.</p>
          <Link href="/teams">
            <button className="bg-primary text-primary-foreground font-bold px-6 py-3 rounded-2xl hover:opacity-90 transition-opacity">
              Browse Teams
            </button>
          </Link>
        </Card>
      ) : (
        <Card className="p-2 md:p-4 bg-card/60">
          {isLoading ? (
            <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-primary w-8 h-8" /></div>
          ) : (
            <div className="flex flex-col space-y-2">
              <AnimatePresence mode="wait">
                {leaderboard?.map((entry, idx) => (
                  <motion.div
                    key={`${tab}-${entry.userId}`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className={`flex items-center p-3 md:p-4 rounded-2xl transition-colors hover:bg-white/50 dark:hover:bg-black/20 ${idx < 3 ? "bg-gradient-to-r from-primary/5 to-transparent" : ""}`}
                  >
                    <div className="w-8 md:w-12 text-center font-display font-black text-xl md:text-2xl shrink-0">
                      {idx === 0 ? <Medal className="w-8 h-8 mx-auto text-yellow-500 drop-shadow-md" /> :
                       idx === 1 ? <Medal className="w-8 h-8 mx-auto text-slate-400 drop-shadow-md" /> :
                       idx === 2 ? <Medal className="w-8 h-8 mx-auto text-amber-700 drop-shadow-md" /> :
                       <span className="text-muted-foreground/50">#{entry.rank}</span>}
                    </div>

                    <div className="ml-2 mr-4 shrink-0">
                      <Avatar src={entry.profileImageUrl} name={entry.displayName || entry.username} size={48} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-foreground truncate text-base md:text-lg">
                        {entry.displayName || entry.username || "Eco Warrior"}
                      </h3>
                      <div className="flex items-center text-xs md:text-sm text-muted-foreground mt-0.5 space-x-3">
                        <span className="font-bold bg-muted px-2 py-0.5 rounded-md">Lvl {entry.level}</span>
                        {entry.teamName && <span className="truncate max-w-[100px] md:max-w-xs">{entry.teamName}</span>}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-black text-primary text-lg md:text-xl font-display">{entry.xp.toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground font-bold uppercase tracking-wider">XP</div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {(!leaderboard || leaderboard.length === 0) && (
                <div className="text-center p-12 text-muted-foreground font-medium">
                  {tab === "team" ? "No team members found. Invite people to join your team!" : "No entries yet. Be the first!"}
                </div>
              )}
            </div>
          )}
        </Card>
      )}
    </div>
    </div>
  );
}
