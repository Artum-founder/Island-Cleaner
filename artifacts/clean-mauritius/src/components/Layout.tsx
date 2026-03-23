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
      className={`flex flex-col md:flex-row items-center justify-center md:justify-start space-y-1 md:space-y-0 md:space-x-4 p-2 md:px-5 md:py-4 rounded-2xl transition-all duration-300 ${
        isActive
          ? "text-primary md:bg-primary/10 shadow-sm md:shadow-none"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
      }`}
    >
      <div className={`${isActive ? "scale-110 drop-shadow-md" : ""} transition-transform duration-300`}>
        {icon}
      </div>
      <span className={`text-[10px] md:text-base font-bold ${isActive ? "opacity-100" : "opacity-80"}`}>
        {label}
      </span>
    </Link>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { logout, isAuthenticated } = useAuth();
  const { isDemoMode, exitDemoMode } = useDemo();

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-background text-foreground overflow-hidden">
      {/* Desktop Sidebar */}
      <nav className="hidden md:flex flex-col w-72 bg-card/80 backdrop-blur-xl border-r border-border p-6 shadow-2xl z-50">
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
            className="flex items-center space-x-4 px-5 py-4 mt-auto text-muted-foreground hover:text-amber-600 hover:bg-amber-50 rounded-2xl font-bold transition-colors"
          >
            <LogOut size={24} />
            <span>Exit Demo</span>
          </button>
        ) : isAuthenticated ? (
          <button
            onClick={logout}
            className="flex items-center space-x-4 px-5 py-4 mt-auto text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-2xl font-bold transition-colors"
          >
            <LogOut size={24} />
            <span>Sign Out</span>
          </button>
        ) : null}
      </nav>

      {/* Main Content */}
      <main className="flex-1 relative flex flex-col h-screen md:h-auto pb-20 md:pb-0 overflow-y-auto bg-slate-50/50">
        <DemoBanner />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 w-full h-full"
        >
          {children}
        </motion.div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full h-20 bg-card/95 backdrop-blur-xl border-t border-border flex items-center justify-around z-50 shadow-[0_-10px_40px_rgba(0,0,0,0.08)] pb-safe">
        <NavItem href="/map" icon={<Map size={22} />} label="Map" />
        <NavItem href="/report" icon={<PlusCircle size={22} />} label="Report" />
        <NavItem href="/leaderboard" icon={<Trophy size={22} />} label="Rank" />
        <NavItem href="/verify" icon={<ShieldCheck size={22} />} label="Verify" />
        <NavItem href="/profile" icon={<User size={22} />} label="Profile" />
      </nav>
    </div>
  );
}
