import React from "react";
import { Link, useLocation } from "wouter";
import { Map, PlusCircle, Trophy, User, Users, LogOut, Info, ShieldCheck } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useDemo } from "@/contexts/DemoContext";
import { DemoBanner } from "@/components/DemoBanner";
import { motion } from "framer-motion";

function NavItem({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  const [location] = useLocation();
  const isActive = location === href || location.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      className={`flex flex-col md:flex-row items-center justify-center md:justify-start space-y-0.5 md:space-y-0 md:space-x-4 px-1 pt-2 pb-1 md:px-5 md:py-4 rounded-2xl transition-all duration-300 min-w-0 flex-1 md:flex-none ${
        isActive
          ? "text-primary md:bg-primary/10"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
      }`}
    >
      <div className={`${isActive ? "scale-110" : ""} transition-transform duration-300 flex-shrink-0`}>
        {icon}
      </div>
      <span className={`text-[9px] md:text-base font-bold leading-tight truncate ${isActive ? "opacity-100" : "opacity-70"}`}>
        {label}
      </span>
    </Link>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { logout, isAuthenticated } = useAuth();
  const { isDemoMode, exitDemoMode } = useDemo();

  return (
    /*
     * Full-viewport container. Uses 100dvh so iOS Safari accounts for its chrome.
     * overflow-hidden prevents body-level scroll — each page controls its own scroll.
     * The flex chain needs min-h-0 on every flex child that must shrink.
     */
    <div
      className="flex flex-col md:flex-row bg-background text-foreground overflow-hidden"
      style={{ height: "100dvh" }}
    >
      {/* ── Desktop Sidebar ─────────────────────────────── */}
      <nav className="hidden md:flex flex-col w-72 flex-shrink-0 bg-card/80 backdrop-blur-xl border-r border-border p-6 shadow-2xl z-50 overflow-y-auto">
        <div className="flex items-center space-x-3 mb-12 pl-2">
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-10 h-10 rounded-xl shadow-md" />
          <h1 className="text-xl font-display font-extrabold text-primary tracking-tight">Clean Mauritius</h1>
        </div>

        <div className="flex-1 space-y-3">
          <NavItem href="/map"          icon={<Map size={24} />}         label="Explore Map" />
          <NavItem href="/report"       icon={<PlusCircle size={24} />}  label="Report Trash" />
          <NavItem href="/leaderboard"  icon={<Trophy size={24} />}      label="Leaderboard" />
          <NavItem href="/teams"        icon={<Users size={24} />}       label="Teams" />
          <NavItem href="/verify"       icon={<ShieldCheck size={24} />} label="Verify" />
          <NavItem href="/profile"      icon={<User size={24} />}        label="My Profile" />
          <NavItem href="/about"        icon={<Info size={24} />}        label="About" />
        </div>

        {isDemoMode ? (
          <button
            onClick={() => exitDemoMode()}
            className="flex items-center space-x-4 px-5 py-4 mt-4 text-muted-foreground hover:text-amber-600 hover:bg-amber-50 rounded-2xl font-bold transition-colors"
          >
            <LogOut size={24} />
            <span>Exit Demo</span>
          </button>
        ) : isAuthenticated ? (
          <button
            onClick={logout}
            className="flex items-center space-x-4 px-5 py-4 mt-4 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-2xl font-bold transition-colors"
          >
            <LogOut size={24} />
            <span>Sign Out</span>
          </button>
        ) : null}
      </nav>

      {/* ── Right column: banner + page + bottom nav ─────── */}
      {/*
       * min-h-0 is CRITICAL here. Without it, flex children default to
       * min-height: auto and the column never constrains its height,
       * causing children's h-full / overflow-y-auto to fail on mobile.
       */}
      <div className="flex-1 flex flex-col overflow-hidden min-h-0 min-w-0">

        <DemoBanner />

        {/*
         * main: flex-1 + min-h-0 gives it a flex-determined height.
         * relative makes it the positioned ancestor for the absolute child.
         * overflow-hidden clips content that would otherwise escape.
         *
         * motion.div: absolute inset-0 stretches it to fill main's flex height.
         * This gives children a concrete parent height so h-full resolves correctly.
         * (body no longer has overflow:hidden so iOS touch events work fine)
         */}
        <main className="flex-1 min-h-0 overflow-hidden relative">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            style={{ position: "absolute", inset: 0 }}
          >
            {children}
          </motion.div>
        </main>

        {/* ── Mobile Bottom Nav ───────────────────────────── */}
        {/*
         * NOT position:fixed — this is a natural flex child.
         * It sits at the bottom of the column, so pages never render under it.
         * Safe area padding handles iPhone home indicator.
         */}
        <nav
          className="md:hidden flex-shrink-0 flex items-stretch border-t border-border bg-card/95 backdrop-blur-xl z-50 shadow-[0_-6px_24px_rgba(0,0,0,0.07)]"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <NavItem href="/map"          icon={<Map size={20} />}         label="Map" />
          <NavItem href="/report"       icon={<PlusCircle size={20} />}  label="Report" />
          <NavItem href="/leaderboard"  icon={<Trophy size={20} />}      label="Rank" />
          <NavItem href="/verify"       icon={<ShieldCheck size={20} />} label="Verify" />
          <NavItem href="/profile"      icon={<User size={20} />}        label="Profile" />
        </nav>
      </div>
    </div>
  );
}
