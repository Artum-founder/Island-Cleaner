import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  Building2, Gift, Info, Leaf, LogIn, LogOut, Map, Plus, PlusCircle, ShieldCheck, Trophy, User, UserCog, Users,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { DemoBanner } from "@/components/DemoBanner";
import { WelcomeGuide } from "@/components/Guide";
import { motion } from "framer-motion";

function useIsActive(href: string) {
  const [location] = useLocation();
  return location === href || location.startsWith(`${href}/`);
}

function SideItem({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  const active = useIsActive(href);
  return (
    <Link
      href={href}
      data-testid={`link-side-${href.slice(1)}`}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl font-bold transition-colors ${
        active ? "text-green-800 bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
      }`}
    >
      {icon} <span>{label}</span>
    </Link>
  );
}

function TabItem({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  const active = useIsActive(href);
  return (
    <Link
      href={href}
      data-testid={`link-tab-${href.slice(1)}`}
      aria-current={active ? "page" : undefined}
      className={`flex-1 min-w-0 h-16 flex flex-col items-center justify-center gap-1 ${active ? "text-green-700" : "text-muted-foreground"}`}
    >
      {icon}
      <span className="text-[11px] font-bold leading-none">{label}</span>
    </Link>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { logout, isAuthenticated } = useAuth();
  const { isDemoMode, exitDemoMode } = useDemo();
  const { data: profile } = useMyProfile();
  const reportActive = useIsActive("/report");
  const [, setLocation] = useLocation();

  return (
    /*
     * Full-viewport container. Uses 100dvh so iOS Safari accounts for its chrome.
     * Each page controls its own scroll; every flex child that must shrink needs min-h-0.
     */
    <div
      className="flex flex-col md:flex-row bg-background text-foreground overflow-hidden"
      style={{ height: "100dvh", paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <nav className="hidden md:flex flex-col w-72 flex-shrink-0 bg-card/80 border-r border-border p-5 z-50 overflow-y-auto">
        <div className="flex items-center gap-3 mb-8 pl-2">
          <img src={`${import.meta.env.BASE_URL}images/logo-mark.webp`} alt="" className="w-11 h-11 rounded-xl" />
          <span className="text-xl font-display font-extrabold text-primary tracking-tight">Island Cleaner</span>
        </div>
        <div className="flex-1 space-y-1">
          <SideItem href="/map" icon={<Map size={22} />} label="Explore Map" />
          <SideItem href="/report" icon={<PlusCircle size={22} />} label="Report Trash" />
          <SideItem href="/verify" icon={<ShieldCheck size={22} />} label="Verify" />
          <SideItem href="/rewards" icon={<Gift size={22} />} label="Rewards" />
          <SideItem href="/leaderboard" icon={<Trophy size={22} />} label="Leaderboard" />
          <SideItem href="/teams" icon={<Users size={22} />} label="Teams" />
          <SideItem href="/profile" icon={<User size={22} />} label="My Profile" />
          <div className="pt-4 mt-4 border-t border-border space-y-1">
            <SideItem href="/partner" icon={<Building2 size={22} />} label="My Organisation" />
            <SideItem href="/environment" icon={<Leaf size={22} />} label="For Organisations" />
            {profile?.isAdmin && <SideItem href="/admin" icon={<UserCog size={22} />} label="Admin" />}
            <SideItem href="/about" icon={<Info size={22} />} label="About" />
          </div>
        </div>
        {(isDemoMode || isAuthenticated) && (
          <button
            data-testid="button-sign-out"
            onClick={isDemoMode ? () => { setLocation("/"); exitDemoMode(); } : logout}
            className="flex items-center gap-3.5 px-4 py-3 mt-4 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-2xl font-bold transition-colors"
          >
            <LogOut size={22} /> {isDemoMode ? "Exit Demo" : "Sign Out"}
          </button>
        )}
      </nav>

      <WelcomeGuide />

      <div className="flex-1 flex flex-col overflow-hidden min-h-0 min-w-0">
        <DemoBanner />
        <main className="flex-1 min-h-0 overflow-hidden relative mb-[calc(64px+env(safe-area-inset-bottom,0px))] md:mb-0">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0"
          >
            {children}
          </motion.div>
        </main>

        {/* position: fixed keeps the bar pinned on every mobile browser; main reserves its height above. */}
        <nav
          className="md:hidden fixed bottom-0 inset-x-0 z-50 flex items-stretch border-t border-border bg-card shadow-[0_-6px_24px_rgba(15,23,42,0.07)]"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <TabItem href="/map" icon={<Map size={22} />} label="Map" />
          <TabItem href="/leaderboard" icon={<Trophy size={22} />} label="Rank" />
          <Link
            href="/report"
            data-testid="link-tab-report"
            aria-current={reportActive ? "page" : undefined}
            className="relative flex-1 min-w-0 h-16 flex flex-col items-center justify-end pb-[13px] text-green-700"
          >
            <span className="absolute -top-5 left-1/2 -ml-7 w-14 h-14 rounded-full bg-primary text-white border-4 border-card flex items-center justify-center shadow-[0_8px_18px_-6px_rgba(22,120,60,0.6)] active:scale-95 transition-transform">
              <Plus size={28} strokeWidth={3} />
            </span>
            <span className="text-[11px] font-bold leading-none">Report</span>
          </Link>
          <TabItem href="/rewards" icon={<Gift size={22} />} label="Rewards" />
          <TabItem href="/profile" icon={<User size={22} />} label="Profile" />
        </nav>
      </div>
    </div>
  );
}

/** Frame for public pages when nobody is signed in. */
export function PublicFrame({ children }: { children: ReactNode }) {
  const { login } = useAuth();
  return (
    <div className="flex flex-col bg-background text-foreground" style={{ height: "100dvh", paddingTop: "env(safe-area-inset-top, 0px)" }}>
      <header className="shrink-0 h-16 px-4 flex items-center justify-between border-b border-border bg-card">
        <Link href="/" data-testid="link-home" className="flex items-center gap-2.5 min-h-11">
          <img src={`${import.meta.env.BASE_URL}images/logo-mark.webp`} alt="" className="w-9 h-9 rounded-lg" />
          <span className="font-display font-extrabold text-lg text-green-700">Island Cleaner</span>
        </Link>
        <button
          onClick={login}
          data-testid="button-sign-in"
          className="min-h-11 px-4 rounded-full bg-primary/10 text-green-800 font-bold text-sm flex items-center gap-2"
        >
          <LogIn size={16} /> Sign in
        </button>
      </header>
      <main className="flex-1 min-h-0">{children}</main>
    </div>
  );
}
