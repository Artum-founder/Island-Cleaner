import React from "react";
import { useGetMyProfile, useGetMyAchievements } from "@workspace/api-client-react";
import { Card } from "@/components/ui/Card";
import { Loader2, Trash2, MapPin, Award, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { getImageUrl } from "@/lib/utils";

export default function ProfilePage() {
  const { data: profile, isLoading: profileLoading } = useGetMyProfile();
  const { data: achievements, isLoading: achievementsLoading } = useGetMyAchievements();

  if (profileLoading || achievementsLoading) {
    return <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-primary w-12 h-12" /></div>;
  }

  if (!profile) return null;

  const level = profile.level || 1;
  const maxXP = level * 1000;
  const progress = Math.min(100, (profile.xp / maxXP) * 100);

  // Gamified Title based on Level
  const getLevelTitle = (lvl: number) => {
    if (lvl < 5) return "Island Newcomer";
    if (lvl < 15) return "Coastline Guardian";
    if (lvl < 30) return "Reef Champion";
    return "Mauritius Legend";
  };

  const getBadgeImage = (key: string) => {
    if (key.includes('champion')) return 'badge-champion.png';
    if (key.includes('guardian')) return 'badge-guardian.png';
    return 'badge-newcomer.png';
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 w-full space-y-8">
      {/* HUD Header */}
      <div className="relative bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl p-6 md:p-10 rounded-3xl shadow-xl border border-white/40 overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-secondary/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
          {/* Avatar */}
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

          {/* Info & XP */}
          <div className="flex-1 w-full text-center md:text-left mt-4 md:mt-2">
            <h1 className="text-3xl md:text-4xl font-display font-black text-foreground mb-1">
              {profile.displayName || profile.username || "Eco Warrior"}
            </h1>
            <p className="text-primary font-bold tracking-wide uppercase text-sm mb-6 flex items-center justify-center md:justify-start">
              <Award className="w-4 h-4 mr-1" /> {getLevelTitle(level)}
            </p>

            <div className="w-full">
              <div className="flex justify-between text-sm font-bold text-muted-foreground mb-2 px-1">
                <span>{profile.xp.toLocaleString()} XP</span>
                <span>{maxXP.toLocaleString()} XP to Lvl {level + 1}</span>
              </div>
              <div className="h-5 w-full bg-muted rounded-full overflow-hidden shadow-inner border border-border/50">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-primary to-green-400 relative"
                >
                  <div className="absolute inset-0 bg-white/20 w-full animate-[shimmer_2s_infinite]" />
                </motion.div>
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

      {/* Badges */}
      <div>
        <h2 className="text-2xl font-display font-bold mb-6 flex items-center">
          <Trophy className="mr-2 text-accent" /> Achievement Gallery
        </h2>
        
        {achievements?.length === 0 ? (
          <Card className="text-center p-8 bg-muted/30">
            <p className="text-muted-foreground font-medium">Complete your first cleanup to earn a badge!</p>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
            {achievements?.map((ach, i) => (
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
    </div>
  );
}

function StatCard({ icon, label, value, isText = false }: { icon: React.ReactNode, label: string, value: string | number, isText?: boolean }) {
  return (
    <Card className="p-4 md:p-5 flex flex-col items-center text-center justify-center">
      <div className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center mb-3">
        {icon}
      </div>
      <div className={`font-black text-foreground mb-1 ${isText ? 'text-lg line-clamp-1' : 'text-2xl md:text-3xl font-display'}`}>
        {value}
      </div>
      <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
        {label}
      </div>
    </Card>
  );
}

const UsersIcon = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round" className={className}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
