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
      className={`flex flex-col md:flex-row items-center justify-center md:justify-start space-y-0.5 md:space-y-0 md:space-x-4 px-2 pt-2 pb-1 md:px-5 md:py-4 rounded-2xl transition-all duration-300 min-w-0 ${
        isActive
          ? "text-primary md:bg-primary/10 shadow-sm md:shadow-none"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
      }`}
    >
      <div className={`${isActive ? "scale-110 drop-shadow-md" : ""} transition-transform duration-300 flex-shrink-0`}>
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
    <div
      className="flex flex-col md:flex-row bg-background text-foreground overflow-hidden"
      style={{ height: "100dvh" }}
    >
      {/* ── Desktop Sidebar ─────────────────────────────── */}
      <nav className="hidden md:flex flex-col w-72 flex-shrink-0 h-full bg-card/80 backdrop-blur-xl border-r border-border p-6 shadow-2xl z-50 overflow-y-auto">
        <div className="flex items-center space-x-3 mb-12 pl-2">
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-10 h-10 rounded-xl shadow-md" />
          <h1 className="text-xl font-display font-extrabold text-primary tracking-tight">Clean Mauritius</h1>
        </div>

        <div className="flex-1 space-y-3">
          <NavItem href="/map" icon={<Map size={24} />} label="Explore Map" />
          <NavItem href="/report" icon={<PlusCircle size={24} />} label="Report Trash" />
          <NavItem href="/leaderboard" icon={<Trophy size={24} />} label="Leaderboard" />
          <NavItem href="/teams" icon={<Users size={24} />} label="Teams" />
          <NavItem href="/verify" icon={<ShieldCheck size={24} />} label="Verify" />
          <NavItem href="/profile" icon={<User size={24} />} label="My Profile" />
          <NavItem href="/about" icon={<Info size={24} />} label="About" />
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

      {/* ── Content Column ──────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <DemoBanner />

        {/* Page content — fills remaining height; each page controls its own scroll */}
        <main className="flex-1 overflow-hidden relative">
          <motion.div
            key={typeof window !== "undefined" ? window.location.pathname : ""}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="absolute inset-0"
          >
            {children}
          </motion.div>
        </main>

        {/* ── Mobile Bottom Nav (NOT fixed — flex child so it never overlaps content) ── */}
        <nav
          className="md:hidden flex-shrink-0 flex items-stretch justify-around bg-card/95 backdrop-blur-xl border-t border-border z-50 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <NavItem href="/map"          icon={<Map size={20} />}        label="Map" />
          <NavItem href="/report"       icon={<PlusCircle size={20} />} label="Report" />
          <NavItem href="/leaderboard"  icon={<Trophy size={20} />}     label="Rank" />
          <NavItem href="/verify"       icon={<ShieldCheck size={20} />} label="Verify" />
          <NavItem href="/profile"      icon={<User size={20} />}       label="Profile" />
        </nav>
      </div>
    </div>
  );
}
