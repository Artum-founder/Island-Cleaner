import React, { useState, useRef } from "react";
import { Link } from "wouter";
import { useGetMyProfile, useGetMyAchievements, useUpdateMyProfile } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useDemo } from "@/contexts/DemoContext";
import { useUpload } from "@workspace/object-storage-web";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Loader2, Trash2, MapPin, Award, Zap, Settings, CheckCircle,
  LocateFixed, X, UserPlus, FlaskConical, Trophy, Users, Target,
  Star, TrendingUp, Leaf, Globe, Bell, BellOff, ChevronRight,
  Calendar, Shield, Flame, BarChart3, Heart, Camera, Share2
} from "lucide-react";
import { ShareModal } from "@/components/share/ShareModal";
import { ProfileShareCard } from "@/components/share/ProfileShareCard";
import { motion } from "framer-motion";
import { getImageUrl } from "@/lib/utils";

function getLevelTitle(lvl: number): string {
  if (lvl < 3) return "Island Newcomer";
  if (lvl < 6) return "Beach Ranger";
  if (lvl < 10) return "Coastline Guardian";
  if (lvl < 20) return "Reef Champion";
  if (lvl < 30) return "Island Hero";
  return "Mauritius Legend";
}

function StatCard({ icon, label, value, sub, color = "bg-card" }: {
  icon: React.ReactNode; label: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <div className={`${color} rounded-2xl p-4 border border-border shadow-sm flex flex-col gap-1`}>
      <div className="flex items-center gap-2 text-muted-foreground mb-1">{icon}<span className="text-xs font-bold uppercase tracking-wider">{label}</span></div>
      <p className="text-2xl font-display font-black text-foreground leading-none">{typeof value === "number" ? value.toLocaleString() : value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className="text-xl font-display font-black flex items-center gap-2 mb-4 text-foreground">
      <span className="text-primary">{icon}</span> {children}
    </h2>
  );
}

const DEMO_CHALLENGES = [
  { id: 1, title: "Beach Warrior", desc: "Clean 3 coastal spots this week", progress: 1, total: 3, xp: 150, icon: "🏖️", color: "from-blue-400 to-cyan-500" },
  { id: 2, title: "Spotter Sprint", desc: "Report 5 new trash spots", progress: 2, total: 5, xp: 125, icon: "📍", color: "from-amber-400 to-orange-500" },
  { id: 3, title: "Community Pick", desc: "Help verify 2 spots reported by others", progress: 0, total: 2, xp: 80, icon: "🤝", color: "from-purple-400 to-pink-500" },
];

const DEMO_LEADERBOARD_RANK = 47;

function DemoProfilePage() {
  const { demoUser, setDemoHomeLat } = useDemo();
  const { login } = useAuth();
  const [homeStatus, setHomeStatus] = useState<"idle" | "locating" | "saved">("idle");
  const [notificationsOn, setNotificationsOn] = useState(true);

  if (!demoUser) return null;

  const level = demoUser.level;
  const nextLevelXP = Math.pow(level, 2) * 100;
  const progress = Math.min(100, (demoUser.xp / nextLevelXP) * 100);
  const currentHome = demoUser.homeLat && demoUser.homeLng
    ? { lat: demoUser.homeLat, lng: demoUser.homeLng } : null;

  const handleDetectHome = () => {
    setHomeStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setDemoHomeLat(pos.coords.latitude, pos.coords.longitude); setHomeStatus("saved"); setTimeout(() => setHomeStatus("idle"), 3000); },
      () => { setHomeStatus("idle"); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="h-full overflow-y-auto overscroll-contain">
      <div className="max-w-2xl mx-auto p-4 space-y-6 pb-8">

        {/* Demo Notice */}
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl px-4 py-3">
          <FlaskConical size={18} className="shrink-0 text-amber-600" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm">Demo mode</p>
            <p className="text-xs opacity-80 truncate">Progress is temporary — create an account to save everything.</p>
          </div>
          <Button size="sm" onClick={login} className="gap-1.5 shrink-0 text-xs">
            <UserPlus size={12} /> Register
          </Button>
        </div>

        {/* ── Hero ── */}
        <div className="relative bg-gradient-to-br from-emerald-500 to-teal-600 p-6 rounded-3xl shadow-xl overflow-hidden text-white">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-black/10 rounded-full blur-xl translate-y-1/2 -translate-x-1/4" />
          <div className="relative z-10 flex items-center gap-5">
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-2xl bg-white/20 border-2 border-white/40 flex items-center justify-center text-4xl shadow-lg">
                🌍
              </div>
              <div className="absolute -bottom-2 -right-2 bg-amber-400 text-white text-xs font-black px-2 py-0.5 rounded-full border border-white shadow">
                Lv.{level}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-0.5">{getLevelTitle(level)}</p>
              <h2 className="text-2xl font-display font-black truncate">{demoUser.displayName}</h2>
              <p className="text-white/60 text-xs">@{demoUser.username}</p>
              <div className="mt-3">
                <div className="flex justify-between text-xs text-white/70 mb-1">
                  <span>{demoUser.xp.toLocaleString()} XP</span>
                  <span>{nextLevelXP.toLocaleString()} to Lv.{level+1}</span>
                </div>
                <div className="h-2.5 bg-white/20 rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1.5, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-amber-300 to-yellow-200 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Stats Grid ── */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard icon={<Trash2 size={16} className="text-primary" />} label="Cleanups" value={demoUser.totalCleanups} />
          <StatCard icon={<MapPin size={16} className="text-secondary" />} label="Reported" value={demoUser.totalReports} />
          <StatCard icon={<Flame size={16} className="text-orange-500" />} label="Streak" value={`${demoUser.streakDays}d`} />
        </div>

        {/* ── Island Rank ── */}
        <Card className="p-4 flex items-center gap-4 bg-gradient-to-r from-primary/5 to-secondary/5 border-primary/20">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0 shadow-md">
            <Trophy size={24} className="text-white" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-0.5">Island Rank</p>
            <p className="text-2xl font-display font-black text-foreground">#{DEMO_LEADERBOARD_RANK}</p>
            <p className="text-xs text-muted-foreground">Out of 1,240 island players</p>
          </div>
          <Link href="/leaderboard">
            <button className="flex items-center gap-1 text-primary text-sm font-bold hover:underline">
              View <ChevronRight size={14} />
            </button>
          </Link>
        </Card>

        {/* ── Impact Summary ── */}
        <div>
          <SectionTitle icon={<Leaf size={20} />}>My Island Impact</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center">
              <p className="text-3xl font-display font-black text-green-700">~{demoUser.totalCleanups * 12}<span className="text-lg">kg</span></p>
              <p className="text-xs text-green-600 font-bold mt-1">Trash Removed</p>
              <p className="text-xs text-green-500">estimated weight</p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-center">
              <p className="text-3xl font-display font-black text-blue-700">{demoUser.totalReports + demoUser.totalCleanups}</p>
              <p className="text-xs text-blue-600 font-bold mt-1">Actions Taken</p>
              <p className="text-xs text-blue-500">reports + cleanups</p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center">
              <p className="text-3xl font-display font-black text-amber-700">{demoUser.streakDays}</p>
              <p className="text-xs text-amber-600 font-bold mt-1">Day Streak</p>
              <p className="text-xs text-amber-500">keep it going!</p>
            </div>
            <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 text-center">
              <p className="text-3xl font-display font-black text-purple-700">{demoUser.achievements.length}</p>
              <p className="text-xs text-purple-600 font-bold mt-1">Badges Earned</p>
              <p className="text-xs text-purple-500">of 6 available</p>
            </div>
          </div>
        </div>

        {/* ── Active Challenges ── */}
        <div>
          <SectionTitle icon={<Target size={20} />}>Active Challenges</SectionTitle>
          <div className="space-y-3">
            {DEMO_CHALLENGES.map((ch) => (
              <Card key={ch.id} className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${ch.color} flex items-center justify-center text-xl shrink-0`}>
                    {ch.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-sm">{ch.title}</p>
                      <span className="text-xs font-black text-primary bg-primary/10 px-2 py-0.5 rounded-full shrink-0">+{ch.xp} XP</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 mb-2">{ch.desc}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(ch.progress / ch.total) * 100}%` }} />
                      </div>
                      <span className="text-xs font-bold text-muted-foreground shrink-0">{ch.progress}/{ch.total}</span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* ── Community Hub ── */}
        <div>
          <SectionTitle icon={<Users size={20} />}>Community Hub</SectionTitle>
          <div className="space-y-3">
            {/* Team card */}
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                  <Shield size={20} className="text-secondary" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm">Team</p>
                  <p className="text-xs text-muted-foreground">You're not in a team yet</p>
                </div>
                <button onClick={login} className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg hover:bg-primary/20 transition-colors">
                  Join a Team
                </button>
              </div>
            </Card>
            {/* Local leaderboard */}
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                  <BarChart3 size={20} className="text-amber-600" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm">Island Leaderboard</p>
                  <p className="text-xs text-muted-foreground">You're ranked #{DEMO_LEADERBOARD_RANK} globally</p>
                </div>
                <Link href="/leaderboard">
                  <button className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg hover:bg-primary/20 transition-colors">
                    View All
                  </button>
                </Link>
              </div>
            </Card>
            {/* Invite */}
            <Card className="p-4 bg-gradient-to-r from-primary/5 to-green-50 border-primary/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                  <Heart size={20} className="text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm">Invite Friends</p>
                  <p className="text-xs text-muted-foreground">More players = cleaner island</p>
                </div>
                <button onClick={login} className="text-xs font-bold text-white bg-primary px-3 py-1.5 rounded-lg hover:bg-primary/90 transition-colors">
                  Share App
                </button>
              </div>
            </Card>
          </div>
        </div>

        {/* ── Recent Activity ── */}
        <div>
          <SectionTitle icon={<TrendingUp size={20} />}>Recent Activity</SectionTitle>
          <Card className="divide-y divide-border">
            {[
              ...demoUser.xpLog.slice(0, 3).map((e, i) => ({ type: "xp", icon: "⚡", label: e.reason, value: `+${e.amount} XP`, at: e.at, key: `xp-${i}` })),
              ...demoUser.cleanups.slice(0, 2).map((c, i) => ({ type: "cleanup", icon: "🧹", label: "Completed a cleanup", value: `+${c.xpAwarded} XP`, at: c.createdAt, key: `cl-${i}` })),
            ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 5).map((item) => (
              <div key={item.key} className="flex items-center gap-3 px-4 py-3">
                <span className="text-xl">{item.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{new Date(item.at).toLocaleDateString()}</p>
                </div>
                <span className="text-sm font-black text-primary shrink-0">{item.value}</span>
              </div>
            ))}
          </Card>
        </div>

        {/* ── My Spots ── */}
        <div>
          <SectionTitle icon={<MapPin size={20} />}>My Reported Spots</SectionTitle>
          <div className="space-y-2">
            {demoUser.spots.map((spot) => (
              <Card key={spot.id} className="p-4 flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full shrink-0 ${
                  spot.status === "cleaned" ? "bg-emerald-500" : spot.severity === "high" ? "bg-red-500" : spot.severity === "medium" ? "bg-amber-400" : "bg-green-400"
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{spot.title}</p>
                  <p className="text-xs text-muted-foreground capitalize">{spot.status === "cleaned" ? "✓ Cleaned" : `Active · ${spot.severity}`}</p>
                </div>
                <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-lg shrink-0">+{spot.xpReward} XP</span>
              </Card>
            ))}
          </div>
        </div>

        {/* ── Achievement Gallery ── */}
        <div>
          <SectionTitle icon={<Star size={20} />}>Achievement Gallery</SectionTitle>
          {demoUser.achievements.length === 0 ? (
            <Card className="text-center p-8 bg-muted/30">
              <p className="text-muted-foreground font-medium">Complete your first cleanup to earn a badge!</p>
            </Card>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {demoUser.achievements.map((ach, i) => (
                <motion.div key={ach.key} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.1, duration: 0.4 }}>
                  <Card className="p-4 flex flex-col items-center text-center group hover:shadow-md transition-shadow cursor-default">
                    <div className="text-4xl mb-2 group-hover:scale-110 transition-transform duration-300">{ach.iconEmoji}</div>
                    <h3 className="font-bold text-xs leading-tight mb-1">{ach.name}</h3>
                    <p className="text-[10px] text-muted-foreground leading-snug hidden sm:block">{ach.description}</p>
                  </Card>
                </motion.div>
              ))}
              {/* Locked badges */}
              {[...Array(Math.max(0, 6 - demoUser.achievements.length))].map((_, i) => (
                <div key={`locked-${i}`} className="bg-muted/50 border border-dashed border-border rounded-2xl p-4 flex flex-col items-center text-center">
                  <div className="text-3xl mb-2 opacity-20">🔒</div>
                  <p className="text-xs text-muted-foreground/50 font-medium">Locked</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Settings ── */}
        <div>
          <SectionTitle icon={<Settings size={20} />}>Settings</SectionTitle>
          <Card className="divide-y divide-border">
            {/* Home Spot */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <MapPin size={16} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">Home Spot</p>
                {currentHome ? (
                  <p className="text-xs text-primary font-mono">📍 {currentHome.lat.toFixed(4)}, {currentHome.lng.toFixed(4)}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">Map opens at Mauritius centre</p>
                )}
              </div>
              <Button size="sm" onClick={handleDetectHome} disabled={homeStatus === "locating"} className="shrink-0 text-xs">
                {homeStatus === "locating" ? <Loader2 size={12} className="animate-spin" /> : homeStatus === "saved" ? "Saved!" : currentHome ? "Update" : "Set Location"}
              </Button>
            </div>

            {/* Display Name */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                <Globe size={16} className="text-secondary" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">Display Name</p>
                <p className="text-xs text-muted-foreground">Save an account to change name</p>
              </div>
              <button onClick={login} className="text-xs font-bold text-primary hover:underline shrink-0">Register</button>
            </div>

            {/* Notifications toggle */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                {notificationsOn ? <Bell size={16} className="text-amber-600" /> : <BellOff size={16} className="text-muted-foreground" />}
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">Notifications</p>
                <p className="text-xs text-muted-foreground">{notificationsOn ? "New spots near you" : "Turned off"}</p>
              </div>
              <button
                onClick={() => setNotificationsOn((v) => !v)}
                className={`w-12 h-6 rounded-full transition-colors duration-300 ${notificationsOn ? "bg-primary" : "bg-muted"} relative`}
              >
                <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${notificationsOn ? "translate-x-6" : "translate-x-0.5"}`} />
              </button>
            </div>

            {/* Language */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                <span className="text-base">🌐</span>
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">Language</p>
                <p className="text-xs text-muted-foreground">English (more coming soon)</p>
              </div>
              <span className="text-xs text-muted-foreground">EN</span>
            </div>

            {/* Demo status */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                <FlaskConical size={16} className="text-amber-600" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">Demo Mode</p>
                <p className="text-xs text-muted-foreground">Data clears when you close this tab</p>
              </div>
              <Button size="sm" onClick={login} className="shrink-0 text-xs gap-1">
                <UserPlus size={12} /> Save Progress
              </Button>
            </div>
          </Card>
        </div>

        {/* ── Register CTA ── */}
        <div className="bg-gradient-to-br from-primary to-green-600 rounded-3xl p-6 text-white text-center shadow-xl">
          <div className="text-4xl mb-3">🌴</div>
          <h3 className="text-xl font-display font-black mb-2">Join the Island Movement</h3>
          <p className="text-white/80 text-sm mb-5">Save your progress, join a team, and compete for real on the island leaderboard.</p>
          <Button onClick={login} className="bg-white text-primary font-black hover:bg-white/90 px-8">
            Create Free Account
          </Button>
        </div>

      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────── */
/*  Real user profile                                                           */
/* ──────────────────────────────────────────────────────────────────────────── */

export default function ProfilePage() {
  const { isAuthenticated, isLoading, logout } = useAuth();
  const { isDemoMode } = useDemo();

  const { data: profile, isLoading: profileLoading, refetch } = useGetMyProfile({
    query: { enabled: isAuthenticated && !isLoading && !isDemoMode }
  } as any);
  const { data: achievements, isLoading: achievementsLoading } = useGetMyAchievements({
    query: { enabled: isAuthenticated && !isLoading && !isDemoMode }
  } as any);
  const { mutateAsync: updateProfile, isPending: isSaving } = useUpdateMyProfile();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const { uploadFile } = useUpload({
    onSuccess: async (res) => {
      try {
        await updateProfile({ body: { profileImageUrl: res.objectPath } });
        refetch();
      } catch {
        // profile save failed — still clear the spinner
      } finally {
        setAvatarUploading(false);
      }
    },
    onError: () => setAvatarUploading(false),
  });

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    setAvatarUploading(true);
    uploadFile(file);
  };

  const [editingDisplay, setEditingDisplay] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [homeStatus, setHomeStatus] = useState<"idle" | "locating" | "saved">("idle");
  const [homeCoords, setHomeCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [notificationsOn, setNotificationsOn] = useState(true);
  const [showProfileShare, setShowProfileShare] = useState(false);

  if (isDemoMode) return <DemoProfilePage />;

  if (isLoading || profileLoading || achievementsLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-primary w-12 h-12" />
        <p className="text-muted-foreground font-medium">Loading your profile…</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center">
        <p className="text-muted-foreground font-medium">Could not load profile. Please refresh.</p>
      </div>
    );
  }

  const level = profile.level || 1;
  const nextLevelXP = Math.pow(level, 2) * 100;
  const progress = Math.min(100, (profile.xp / nextLevelXP) * 100);

  const handleSaveDisplayName = async () => {
    await updateProfile({ body: { displayName } });
    setEditingDisplay(false);
    refetch();
  };

  const handleDetectHomeSpot = () => {
    setHomeStatus("locating");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setHomeCoords({ lat, lng });
          await updateProfile({ body: { homeLat: lat, homeLng: lng } });
          setHomeStatus("saved");
          refetch();
          setTimeout(() => setHomeStatus("idle"), 3000);
        } catch {
          setHomeStatus("idle");
        }
      },
      () => setHomeStatus("idle"),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
    // Safety timeout — if geolocation never fires either callback
    setTimeout(() => setHomeStatus((s) => s === "locating" ? "idle" : s), 12000);
  };

  const handleClearHomeSpot = async () => {
    await updateProfile({ body: { homeLat: null, homeLng: null } });
    setHomeCoords(null);
    refetch();
  };

  const currentHome = homeCoords ?? (profile.homeLat && profile.homeLng ? { lat: profile.homeLat, lng: profile.homeLng } : null);

  return (
    <>
    <div className="h-full overflow-y-auto overscroll-contain">
      <div className="max-w-2xl mx-auto p-4 space-y-6 pb-8">

        {/* ── Hero ── */}
        <div className="relative bg-gradient-to-br from-primary to-green-600 p-6 rounded-3xl shadow-xl overflow-hidden text-white">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/4" />
          <div className="relative z-10 flex items-center gap-5">
            <div className="relative shrink-0">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarFile}
              />
              <button
                onClick={() => avatarInputRef.current?.click()}
                className="relative group block w-20 h-20 rounded-2xl border-2 border-white/40 overflow-hidden shadow-lg"
                title="Change profile photo"
              >
                {/* Avatar with initials fallback */}
                {(avatarPreview || profile.profileImageUrl) ? (
                  <img
                    src={avatarPreview ?? getImageUrl(profile.profileImageUrl)}
                    alt="Profile"
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-white/20 text-white text-3xl font-black select-none">
                    {(profile.displayName || profile.username || "?").slice(0, 1).toUpperCase()}
                  </div>
                )}
                {/* Camera overlay on hover / uploading */}
                <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 bg-black/50 ${avatarUploading ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
                  {avatarUploading
                    ? <Loader2 size={22} className="text-white animate-spin" />
                    : <Camera size={22} className="text-white" />
                  }
                </div>
              </button>
              <div className="absolute -bottom-2 -right-2 bg-amber-400 text-white text-xs font-black px-2 py-0.5 rounded-full border border-white shadow">
                Lv.{level}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-0.5">{getLevelTitle(level)}</p>
              <div className="flex items-center gap-2">
                {editingDisplay ? (
                  <div className="flex items-center gap-2 w-full">
                    <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)}
                      className="bg-white/20 border-white/30 text-white placeholder:text-white/50 h-8 text-sm" autoFocus />
                    <button onClick={handleSaveDisplayName} disabled={isSaving} className="text-white/80 hover:text-white">
                      {isSaving ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />}
                    </button>
                    <button onClick={() => setEditingDisplay(false)} className="text-white/60 hover:text-white"><X size={18} /></button>
                  </div>
                ) : (
                  <button onClick={() => { setDisplayName(profile.displayName || profile.username || ""); setEditingDisplay(true); }}
                    className="text-2xl font-display font-black truncate hover:opacity-80 transition-opacity text-left">
                    {profile.displayName || profile.username || "Eco Warrior"}
                  </button>
                )}
              </div>
              <p className="text-white/60 text-xs">@{profile.username}</p>
              <div className="mt-3">
                <div className="flex justify-between text-xs text-white/70 mb-1">
                  <span>{profile.xp.toLocaleString()} XP</span>
                  <span>{nextLevelXP.toLocaleString()} to Lv.{level+1}</span>
                </div>
                <div className="h-2.5 bg-white/20 rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1.5, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-amber-300 to-yellow-200 rounded-full" />
                </div>
              </div>
              {/* Share profile */}
              <button
                onClick={() => setShowProfileShare(true)}
                className="mt-3 flex items-center gap-1.5 text-xs font-bold text-white/70 hover:text-white transition-colors bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full w-fit"
              >
                <Share2 size={12} /> Share Profile
              </button>
            </div>
          </div>
        </div>

        {/* ── Stats Grid ── */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard icon={<Trash2 size={16} className="text-primary" />} label="Cleanups" value={profile.totalCleanups} />
          <StatCard icon={<MapPin size={16} className="text-secondary" />} label="Reported" value={profile.totalReports} />
          <StatCard icon={<Flame size={16} className="text-orange-500" />} label="Streak" value={`${profile.streakDays}d`} />
        </div>

        {/* ── Island Rank ── */}
        <Card className="p-4 flex items-center gap-4 bg-gradient-to-r from-primary/5 to-secondary/5 border-primary/20">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0 shadow-md">
            <Trophy size={24} className="text-white" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-0.5">Island Rank</p>
            <p className="text-2xl font-display font-black">Leaderboard</p>
            <p className="text-xs text-muted-foreground">Check your position island-wide</p>
          </div>
          <Link href="/leaderboard">
            <button className="flex items-center gap-1 text-primary text-sm font-bold hover:underline">
              View <ChevronRight size={14} />
            </button>
          </Link>
        </Card>

        {/* ── Impact Summary ── */}
        <div>
          <SectionTitle icon={<Leaf size={20} />}>My Island Impact</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center">
              <p className="text-3xl font-display font-black text-green-700">~{profile.totalCleanups * 12}<span className="text-lg">kg</span></p>
              <p className="text-xs text-green-600 font-bold mt-1">Trash Removed</p>
              <p className="text-xs text-green-500">estimated weight</p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-center">
              <p className="text-3xl font-display font-black text-blue-700">{profile.totalReports + profile.totalCleanups}</p>
              <p className="text-xs text-blue-600 font-bold mt-1">Actions Taken</p>
              <p className="text-xs text-blue-500">reports + cleanups</p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center">
              <p className="text-3xl font-display font-black text-amber-700">{profile.streakDays}</p>
              <p className="text-xs text-amber-600 font-bold mt-1">Day Streak</p>
              <p className="text-xs text-amber-500">keep it going!</p>
            </div>
            <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 text-center">
              <p className="text-3xl font-display font-black text-purple-700">{achievements?.length ?? 0}</p>
              <p className="text-xs text-purple-600 font-bold mt-1">Badges Earned</p>
              <p className="text-xs text-purple-500">achievements unlocked</p>
            </div>
          </div>
        </div>

        {/* ── Active Challenges ── */}
        <div>
          <SectionTitle icon={<Target size={20} />}>Active Challenges</SectionTitle>
          <div className="space-y-3">
            {DEMO_CHALLENGES.map((ch) => (
              <Card key={ch.id} className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${ch.color} flex items-center justify-center text-xl shrink-0`}>
                    {ch.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-sm">{ch.title}</p>
                      <span className="text-xs font-black text-primary bg-primary/10 px-2 py-0.5 rounded-full shrink-0">+{ch.xp} XP</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 mb-2">{ch.desc}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${(ch.progress / ch.total) * 100}%` }} />
                      </div>
                      <span className="text-xs font-bold text-muted-foreground shrink-0">{ch.progress}/{ch.total}</span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* ── Community Hub ── */}
        <div>
          <SectionTitle icon={<Users size={20} />}>Community Hub</SectionTitle>
          <div className="space-y-3">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                  <Shield size={20} className="text-secondary" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm">Team</p>
                  <p className="text-xs text-muted-foreground">{profile.teamName ? profile.teamName : "No team yet"}</p>
                </div>
                <Link href="/teams">
                  <button className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg hover:bg-primary/20 transition-colors">
                    {profile.teamName ? "View Team" : "Browse Teams"}
                  </button>
                </Link>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                  <BarChart3 size={20} className="text-amber-600" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm">Island Leaderboard</p>
                  <p className="text-xs text-muted-foreground">See where you rank island-wide</p>
                </div>
                <Link href="/leaderboard">
                  <button className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg hover:bg-primary/20 transition-colors">
                    View All
                  </button>
                </Link>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center shrink-0">
                  <Calendar size={20} className="text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm">Upcoming Events</p>
                  <p className="text-xs text-muted-foreground">Island cleanup days & challenges</p>
                </div>
                <Link href="/teams">
                  <button className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg hover:bg-primary/20 transition-colors">
                    Explore
                  </button>
                </Link>
              </div>
            </Card>
          </div>
        </div>

        {/* ── Achievement Gallery ── */}
        <div>
          <SectionTitle icon={<Star size={20} />}>Achievement Gallery</SectionTitle>
          {!achievements || achievements.length === 0 ? (
            <Card className="text-center p-8 bg-muted/30">
              <p className="text-4xl mb-3">🔒</p>
              <p className="text-muted-foreground font-medium">Complete your first cleanup to earn a badge!</p>
            </Card>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {achievements.map((ach: any, i: number) => (
                <motion.div key={ach.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.1, duration: 0.4 }}>
                  <Card className="p-4 flex flex-col items-center text-center hover:shadow-md transition-shadow cursor-default">
                    <div className="w-16 h-16 mb-2">
                      <img src={`${import.meta.env.BASE_URL}images/${getBadgeImage(ach.key ?? "")}`} alt={ach.name} className="w-full h-full object-contain" />
                    </div>
                    <h3 className="font-bold text-xs leading-tight mb-1">{ach.name}</h3>
                    <p className="text-[10px] text-muted-foreground">{ach.description}</p>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* ── Settings ── */}
        <div>
          <SectionTitle icon={<Settings size={20} />}>Settings</SectionTitle>
          <Card className="divide-y divide-border">
            {/* Profile Photo */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Camera size={16} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">Profile Photo</p>
                <p className="text-xs text-muted-foreground">{avatarUploading ? "Uploading…" : "Tap your photo above to change it"}</p>
              </div>
              <button
                onClick={() => avatarInputRef.current?.click()}
                disabled={avatarUploading}
                className="text-xs font-bold text-primary hover:underline shrink-0 disabled:opacity-40"
              >
                {avatarUploading ? <Loader2 size={12} className="animate-spin" /> : "Change"}
              </button>
            </div>

            {/* Home Spot */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <MapPin size={16} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">Home Spot</p>
                {currentHome ? (
                  <p className="text-xs text-primary font-mono">📍 {currentHome.lat.toFixed(4)}, {currentHome.lng.toFixed(4)}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">Map centres on all of Mauritius</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {currentHome && (
                  <button onClick={handleClearHomeSpot} className="text-xs text-destructive font-bold hover:underline">Clear</button>
                )}
                <Button size="sm" onClick={handleDetectHomeSpot} disabled={homeStatus === "locating"} className="text-xs">
                  {homeStatus === "locating" ? <Loader2 size={12} className="animate-spin" /> : homeStatus === "saved" ? "Saved!" : currentHome ? "Update" : "Set"}
                </Button>
              </div>
            </div>

            {/* Display Name */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                <Globe size={16} className="text-secondary" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">Display Name</p>
                <p className="text-xs text-muted-foreground">{profile.displayName || profile.username}</p>
              </div>
              <button onClick={() => { setDisplayName(profile.displayName || profile.username || ""); setEditingDisplay(true); }}
                className="text-xs font-bold text-primary hover:underline shrink-0">Edit</button>
            </div>

            {/* Notifications */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                {notificationsOn ? <Bell size={16} className="text-amber-600" /> : <BellOff size={16} className="text-muted-foreground" />}
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">Notifications</p>
                <p className="text-xs text-muted-foreground">{notificationsOn ? "New spots near you" : "Turned off"}</p>
              </div>
              <button onClick={() => setNotificationsOn((v) => !v)}
                className={`w-12 h-6 rounded-full transition-colors duration-300 ${notificationsOn ? "bg-primary" : "bg-muted"} relative shrink-0`}>
                <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${notificationsOn ? "translate-x-6" : "translate-x-0.5"}`} />
              </button>
            </div>

            {/* Language */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                <span className="text-base">🌐</span>
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">Language</p>
                <p className="text-xs text-muted-foreground">English (more coming soon)</p>
              </div>
              <span className="text-xs text-muted-foreground">EN</span>
            </div>

            {/* Sign out */}
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                <X size={16} className="text-destructive" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">Sign Out</p>
                <p className="text-xs text-muted-foreground">Return to the landing page</p>
              </div>
              <button onClick={logout} className="text-xs font-bold text-destructive hover:underline shrink-0">Sign Out</button>
            </div>
          </Card>
        </div>

      </div>
    </div>

    {/* Share profile modal */}
    {showProfileShare && (
      <ShareModal
        title="Share Your Profile 🌿"
        filename={`profile-${profile.username}`}
        onClose={() => setShowProfileShare(false)}
      >
        <ProfileShareCard
          displayName={profile.displayName || profile.username || "Eco Warrior"}
          username={profile.username || ""}
          profileImageUrl={avatarPreview ?? profile.profileImageUrl}
          level={level}
          xp={profile.xp}
          totalCleanups={profile.totalCleanups}
          streakDays={profile.streakDays}
          levelTitle={getLevelTitle(level)}
        />
      </ShareModal>
    )}
    </>
  );
}

function getBadgeImage(key: string): string {
  if (key.includes("champion") || key.includes("level_10") || key.includes("level_20")) return "badge-champion.png";
  if (key.includes("guardian") || key.includes("city") || key.includes("level_5")) return "badge-guardian.png";
  return "badge-newcomer.png";
}
