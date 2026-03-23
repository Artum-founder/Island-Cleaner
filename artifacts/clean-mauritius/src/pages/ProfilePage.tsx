import React, { useState } from "react";
import { Link } from "wouter";
import { useGetMyProfile, useGetMyAchievements, useUpdateMyProfile } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useDemo } from "@/contexts/DemoContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Loader2, Trash2, MapPin, Award, Zap, Settings, CheckCircle,
  LocateFixed, X, UserPlus, FlaskConical
} from "lucide-react";
import { motion } from "framer-motion";
import { getImageUrl } from "@/lib/utils";

const Trophy = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>
);

const UsersIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
);

function getLevelTitle(lvl: number): string {
  if (lvl < 5) return "Island Newcomer";
  if (lvl < 15) return "Coastline Guardian";
  if (lvl < 30) return "Reef Champion";
  return "Mauritius Legend";
}

function getBadgeImage(key: string): string {
  if (key.includes("champion") || key.includes("level_10") || key.includes("level_20")) return "badge-champion.png";
  if (key.includes("guardian") || key.includes("city") || key.includes("level_5")) return "badge-guardian.png";
  return "badge-newcomer.png";
}

function DemoProfilePage() {
  const { demoUser, addDemoXP, setDemoHomeLat } = useDemo();
  const { login } = useAuth();
  const [homeStatus, setHomeStatus] = useState<"idle" | "locating" | "saved">("idle");

  if (!demoUser) return null;

  const level = demoUser.level;
  const nextLevelXP = Math.pow(level, 2) * 100;
  const progress = Math.min(100, (demoUser.xp / nextLevelXP) * 100);
  const currentHome = demoUser.homeLat && demoUser.homeLng
    ? { lat: demoUser.homeLat, lng: demoUser.homeLng }
    : null;

  const handleDetectHome = () => {
    setHomeStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDemoHomeLat(pos.coords.latitude, pos.coords.longitude);
        setHomeStatus("saved");
        setTimeout(() => setHomeStatus("idle"), 3000);
      },
      () => {
        setHomeStatus("idle");
        alert("Could not get your location. Please allow location access.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 w-full space-y-8 pb-12">
      {/* Demo Notice */}
      <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl px-5 py-4">
        <FlaskConical size={20} className="shrink-0 text-amber-600" />
        <div className="flex-1">
          <p className="font-bold text-sm">Demo mode active</p>
          <p className="text-xs mt-0.5">You are exploring with temporary session data. Progress, reports, and achievements in demo mode are not permanently saved.</p>
        </div>
        <Button size="sm" onClick={login} className="gap-1.5 shrink-0">
          <UserPlus size={14} /> Register
        </Button>
      </div>

      {/* Profile Header */}
      <div className="relative bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl p-6 md:p-10 rounded-3xl shadow-xl border border-white/40 overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
          <div className="relative shrink-0">
            <div className="w-28 h-28 md:w-36 md:h-36 rounded-full p-1 bg-gradient-to-tr from-amber-400 to-orange-500 shadow-xl">
              <div className="w-full h-full rounded-full bg-amber-100 border-4 border-card flex items-center justify-center text-4xl">
                🌍
              </div>
            </div>
            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-amber-500 text-white px-4 py-1 rounded-full font-black text-sm shadow-lg border-2 border-white whitespace-nowrap">
              Level {level}
            </div>
          </div>

          <div className="flex-1 w-full text-center md:text-left mt-4 md:mt-2">
            <h2 className="text-2xl md:text-4xl font-display font-black text-foreground mb-1">
              {demoUser.displayName}
            </h2>
            <p className="text-amber-600 font-bold tracking-wide uppercase text-sm mb-6 flex items-center justify-center md:justify-start">
              <Award className="w-4 h-4 mr-1" /> {getLevelTitle(level)} — Demo Mode
            </p>

            <div className="w-full">
              <div className="flex justify-between text-sm font-bold text-muted-foreground mb-2 px-1">
                <span>{demoUser.xp.toLocaleString()} XP</span>
                <span>{nextLevelXP.toLocaleString()} XP to Lvl {level + 1}</span>
              </div>
              <div className="h-5 w-full bg-muted rounded-full overflow-hidden shadow-inner border border-border/50">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-400"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Trash2 className="text-primary" />} label="Cleanups" value={demoUser.totalCleanups} />
        <StatCard icon={<MapPin className="text-secondary" />} label="Spots Found" value={demoUser.totalReports} />
        <StatCard icon={<Zap className="text-accent" />} label="Day Streak" value={demoUser.streakDays} />
        <StatCard icon={<UsersIcon className="text-purple-500" />} label="Team" value="None" isText />
      </div>

      {/* XP History */}
      {demoUser.xpLog.length > 0 && (
        <div>
          <h2 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
            <Zap className="text-accent" size={20} /> Recent XP
          </h2>
          <Card className="divide-y divide-border">
            {demoUser.xpLog.slice(0, 5).map((entry, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3">
                <span className="text-sm text-foreground font-medium">{entry.reason}</span>
                <span className="text-sm font-black text-primary">+{entry.amount} XP</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* Settings */}
      <div>
        <h2 className="text-2xl font-display font-bold mb-5 flex items-center">
          <Settings className="mr-2 text-muted-foreground" size={22} /> Settings
        </h2>
        <Card className="p-6 space-y-6">
          {/* Home Spot */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <h3 className="font-bold text-base flex items-center gap-2">
                <MapPin size={18} className="text-primary" /> Home Spot
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Set your home location so the map opens centred on your area. Saved to your demo session.
              </p>
              {currentHome && (
                <p className="text-xs text-primary font-mono mt-2 bg-primary/5 px-3 py-1.5 rounded-lg inline-block">
                  📍 {currentHome.lat.toFixed(5)}, {currentHome.lng.toFixed(5)}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                onClick={handleDetectHome}
                disabled={homeStatus === "locating"}
                className="gap-2"
              >
                {homeStatus === "locating" ? (
                  <><Loader2 size={15} className="animate-spin" /> Locating…</>
                ) : homeStatus === "saved" ? (
                  <><CheckCircle size={15} /> Saved!</>
                ) : (
                  <><LocateFixed size={15} /> {currentHome ? "Update Location" : "Use My Location"}</>
                )}
              </Button>
            </div>
          </div>

          <hr className="border-border" />

          {/* Demo status */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <h3 className="font-bold text-base">Demo Status</h3>
              <p className="text-sm text-muted-foreground mt-1">
                All data in this session is temporary and will be cleared when you close this browser tab.
              </p>
            </div>
            <Button size="sm" onClick={login} className="gap-1.5 shrink-0">
              <UserPlus size={15} /> Create Account
            </Button>
          </div>
        </Card>
      </div>

      {/* Badges */}
      <div>
        <h2 className="text-2xl font-display font-bold mb-6 flex items-center">
          <Trophy className="mr-2 text-accent" /> Achievement Gallery
        </h2>

        {demoUser.achievements.length === 0 ? (
          <Card className="text-center p-8 bg-muted/30">
            <p className="text-muted-foreground font-medium">Complete your first cleanup to earn a badge!</p>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
            {demoUser.achievements.map((ach, i) => (
              <motion.div
                key={ach.key}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
              >
                <Card className="p-4 flex flex-col items-center text-center group hover:bg-card/90 transition-colors cursor-default">
                  <div className="w-20 h-20 mb-3 group-hover:scale-110 transition-transform duration-300 text-5xl flex items-center justify-center">
                    {ach.iconEmoji}
                  </div>
                  <h3 className="font-bold text-sm leading-tight mb-1">{ach.name}</h3>
                  <p className="text-xs text-muted-foreground leading-snug">{ach.description}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Communities & Groups */}
      <div>
        <h2 className="text-2xl font-display font-bold mb-5 flex items-center">
          <UsersIcon className="mr-2 text-secondary" /> Communities & Groups
        </h2>
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center flex-shrink-0">
              <UsersIcon className="text-secondary w-6 h-6" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-base">No team yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Teams are session-only in demo mode. Create an account to join a real school or community group.
              </p>
            </div>
            <button
              onClick={login}
              className="shrink-0 text-xs font-bold text-primary underline hover:opacity-80 transition-opacity"
            >
              Register
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { isAuthenticated, isLoading } = useAuth();
  const { isDemoMode } = useDemo();

  const { data: profile, isLoading: profileLoading, refetch } = useGetMyProfile({
    query: { enabled: isAuthenticated && !isLoading && !isDemoMode }
  } as any);
  const { data: achievements, isLoading: achievementsLoading } = useGetMyAchievements({
    query: { enabled: isAuthenticated && !isLoading && !isDemoMode }
  } as any);
  const { mutateAsync: updateProfile, isPending: isSaving } = useUpdateMyProfile();

  const [editingDisplay, setEditingDisplay] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [homeStatus, setHomeStatus] = useState<"idle" | "locating" | "saved">("idle");
  const [homeCoords, setHomeCoords] = useState<{ lat: number; lng: number } | null>(null);

  if (isDemoMode) {
    return <DemoProfilePage />;
  }

  if (isLoading || profileLoading || achievementsLoading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-primary w-12 h-12" />
        <p className="text-muted-foreground font-medium">Loading your profile…</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-12 text-center">
        <p className="text-muted-foreground font-medium">Could not load profile. Please refresh the page.</p>
      </div>
    );
  }

  const level = profile.level || 1;
  const nextLevelXP = Math.pow(level, 2) * 100;
  const progress = Math.min(100, (profile.xp / nextLevelXP) * 100);

  const handleSaveDisplayName = async () => {
    await updateProfile({ body: { displayName } } as any);
    setEditingDisplay(false);
    refetch();
  };

  const handleDetectHomeSpot = () => {
    setHomeStatus("locating");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setHomeCoords({ lat, lng });
        await updateProfile({ body: { homeLat: lat, homeLng: lng } as any } as any);
        setHomeStatus("saved");
        refetch();
        setTimeout(() => setHomeStatus("idle"), 3000);
      },
      () => {
        setHomeStatus("idle");
        alert("Could not get your location. Please allow location access.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleClearHomeSpot = async () => {
    await updateProfile({ body: { homeLat: null, homeLng: null } as any } as any);
    setHomeCoords(null);
    refetch();
  };

  const currentHome = homeCoords ?? (profile.homeLat && profile.homeLng ? { lat: profile.homeLat, lng: profile.homeLng } : null);

  return (
    <div className="h-full overflow-y-auto overscroll-contain">
    <div className="max-w-4xl mx-auto p-4 md:p-8 w-full space-y-8 pb-8">
      {/* HUD Header */}
      <div className="relative bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl p-6 md:p-10 rounded-3xl shadow-xl border border-white/40 overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-secondary/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3" />

        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
          <div className="relative shrink-0">
            <div className="w-28 h-28 md:w-36 md:h-36 rounded-full p-1 bg-gradient-to-tr from-primary to-secondary shadow-xl">
              <img
                src={getImageUrl(profile.profileImageUrl)}
                className="w-full h-full rounded-full object-cover border-4 border-card"
                alt="Profile"
              />
            </div>
            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground px-4 py-1 rounded-full font-black text-sm md:text-base shadow-lg border-2 border-white whitespace-nowrap">
              Level {level}
            </div>
          </div>

          <div className="flex-1 w-full text-center md:text-left mt-4 md:mt-2">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-2 mb-1">
              {editingDisplay ? (
                <div className="flex items-center gap-2 w-full max-w-xs">
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Display name"
                    className="text-lg font-bold"
                    autoFocus
                  />
                  <button onClick={handleSaveDisplayName} disabled={isSaving} className="text-primary hover:text-primary/80">
                    {isSaving ? <Loader2 size={20} className="animate-spin" /> : <CheckCircle size={20} />}
                  </button>
                  <button onClick={() => setEditingDisplay(false)} className="text-muted-foreground hover:text-foreground"><X size={20} /></button>
                </div>
              ) : (
                <button
                  onClick={() => { setDisplayName(profile.displayName || profile.username || ""); setEditingDisplay(true); }}
                  className="text-2xl md:text-4xl font-display font-black text-foreground hover:text-primary transition-colors flex items-center gap-2 group"
                >
                  {profile.displayName || profile.username || "Eco Warrior"}
                  <span className="text-sm font-normal text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">✏️ edit</span>
                </button>
              )}
            </div>
            <p className="text-primary font-bold tracking-wide uppercase text-sm mb-6 flex items-center justify-center md:justify-start">
              <Award className="w-4 h-4 mr-1" /> {getLevelTitle(level)}
            </p>

            <div className="w-full">
              <div className="flex justify-between text-sm font-bold text-muted-foreground mb-2 px-1">
                <span>{profile.xp.toLocaleString()} XP</span>
                <span>{nextLevelXP.toLocaleString()} XP to Lvl {level + 1}</span>
              </div>
              <div className="h-5 w-full bg-muted rounded-full overflow-hidden shadow-inner border border-border/50">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-primary to-green-400"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Trash2 className="text-primary" />} label="Cleanups" value={profile.totalCleanups} />
        <StatCard icon={<MapPin className="text-secondary" />} label="Spots Found" value={profile.totalReports} />
        <StatCard icon={<Zap className="text-accent" />} label="Day Streak" value={profile.streakDays} />
        <StatCard icon={<UsersIcon className="text-purple-500" />} label="Team" value={profile.teamName || "None"} isText />
      </div>

      {/* Settings */}
      <div>
        <h2 className="text-2xl font-display font-bold mb-5 flex items-center">
          <Settings className="mr-2 text-muted-foreground" size={22} /> Settings
        </h2>
        <Card className="p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <h3 className="font-bold text-base flex items-center gap-2">
                <MapPin size={18} className="text-primary" /> Home Spot
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Set your home location so the map always opens centred on your area.
              </p>
              {currentHome && (
                <p className="text-xs text-primary font-mono mt-2 bg-primary/5 px-3 py-1.5 rounded-lg inline-block">
                  📍 {currentHome.lat.toFixed(5)}, {currentHome.lng.toFixed(5)}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {currentHome && (
                <Button variant="outline" size="sm" onClick={handleClearHomeSpot} className="text-destructive border-destructive/30 hover:bg-destructive/5">
                  Clear
                </Button>
              )}
              <Button
                size="sm"
                onClick={handleDetectHomeSpot}
                disabled={homeStatus === "locating"}
                className="gap-2"
              >
                {homeStatus === "locating" ? (
                  <><Loader2 size={15} className="animate-spin" /> Locating…</>
                ) : homeStatus === "saved" ? (
                  <><CheckCircle size={15} /> Saved!</>
                ) : (
                  <><LocateFixed size={15} /> {currentHome ? "Update Location" : "Use My Location"}</>
                )}
              </Button>
            </div>
          </div>

          <hr className="border-border" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <h3 className="font-bold text-base">Display Name</h3>
              <p className="text-sm text-muted-foreground mt-1">
                The name shown on the leaderboard and your public profile.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => { setDisplayName(profile.displayName || profile.username || ""); setEditingDisplay(true); }}
              className="shrink-0"
            >
              ✏️ Edit Name
            </Button>
          </div>
        </Card>
      </div>

      {/* Badges */}
      <div>
        <h2 className="text-2xl font-display font-bold mb-6 flex items-center">
          <Trophy className="mr-2 text-accent" /> Achievement Gallery
        </h2>

        {!achievements || achievements.length === 0 ? (
          <Card className="text-center p-8 bg-muted/30">
            <p className="text-muted-foreground font-medium">Complete your first cleanup to earn a badge!</p>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
            {achievements.map((ach, i) => (
              <motion.div
                key={ach.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
              >
                <Card className="p-4 flex flex-col items-center text-center group hover:bg-card/90 transition-colors cursor-default">
                  <div className="w-20 h-20 mb-4 group-hover:scale-110 transition-transform duration-300">
                    <img
                      src={`${import.meta.env.BASE_URL}images/${getBadgeImage(ach.key)}`}
                      alt={ach.name}
                      className="w-full h-full object-contain drop-shadow-xl"
                    />
                  </div>
                  <h3 className="font-bold text-sm leading-tight mb-1">{ach.name}</h3>
                  <p className="text-xs text-muted-foreground leading-snug">{ach.description}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Communities & Groups */}
      <div>
        <h2 className="text-2xl font-display font-bold mb-5 flex items-center">
          <UsersIcon className="mr-2 text-secondary" /> Communities & Groups
        </h2>
        <Card className="p-6 space-y-4">
          {profile.teamId ? (
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center flex-shrink-0">
                <UsersIcon className="text-secondary w-6 h-6" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-base">{profile.teamName || "Your Team"}</p>
                <p className="text-sm text-muted-foreground mt-0.5">Active member · contributing XP to group total</p>
              </div>
              <Link href="/teams">
                <button className="text-xs font-bold text-primary border border-primary/30 rounded-xl px-3 py-1.5 hover:bg-primary/5 transition-colors">
                  View Team
                </button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center flex-shrink-0">
                <UsersIcon className="text-muted-foreground w-6 h-6" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-base text-muted-foreground">No team yet</p>
                <p className="text-sm text-muted-foreground mt-0.5">Join a school or community group to compete on team leaderboards.</p>
              </div>
              <Link href="/teams">
                <button className="text-xs font-bold bg-primary text-primary-foreground rounded-xl px-3 py-1.5 hover:opacity-90 transition-opacity">
                  Browse Teams
                </button>
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
    </div>
  );
}

function StatCard({ icon, label, value, isText = false }: { icon: React.ReactNode; label: string; value: string | number; isText?: boolean }) {
  return (
    <Card className="p-4 md:p-5 flex flex-col items-center text-center justify-center">
      <div className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center mb-3">{icon}</div>
      <div className={`font-black text-foreground mb-1 ${isText ? "text-lg line-clamp-1" : "text-2xl md:text-3xl font-display"}`}>{value}</div>
      <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{label}</div>
    </Card>
  );
}
