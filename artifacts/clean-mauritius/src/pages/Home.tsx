import React, { useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/Button";
import { motion } from "framer-motion";
import { Loader2, Leaf, MapPin, Trophy } from "lucide-react";

export default function Home() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      setLocation("/map");
    }
  }, [isLoading, isAuthenticated, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  if (isAuthenticated) return null;

  return (
    <div className="min-h-screen relative flex flex-col overflow-hidden bg-foreground">
      {/* Background with Gradient Wash */}
      <div className="absolute inset-0 z-0">
        <img 
          src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
          alt="Hero Background" 
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-background/95" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 text-center max-w-4xl mx-auto w-full">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="flex flex-col items-center"
        >
          <div className="w-32 h-32 md:w-40 md:h-40 bg-white p-2 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] mb-8 transform rotate-3">
            <img src={`${import.meta.env.BASE_URL}images/logo.png`} className="w-full h-full rounded-2xl object-cover" alt="Logo" />
          </div>
          
          <h1 className="text-5xl md:text-7xl font-display font-black text-white drop-shadow-2xl mb-6 tracking-tight">
            Clean <span className="text-primary brightness-125">Mauritius</span>
          </h1>
          
          <p className="text-lg md:text-2xl text-white/90 font-medium mb-12 max-w-xl drop-shadow-lg leading-relaxed">
            Turn trash pickup into an island-wide game. Report spots, clean them up, earn XP, and become a local legend.
          </p>

          <Button 
            onClick={login} 
            size="lg" 
            className="text-xl md:text-2xl px-12 py-6 rounded-3xl shadow-[0_0_40px_rgba(34,197,94,0.5)] hover:scale-105 animate-pulse-slow"
          >
            Play & Save The Island
          </Button>
        </motion.div>
      </div>

      {/* How it works bottom bar */}
      <div className="relative z-10 bg-background/95 backdrop-blur-xl border-t border-white/10 p-8 md:p-12 mt-auto">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center text-primary shrink-0">
              <MapPin size={32} />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-lg text-foreground">1. Spot & Report</h3>
              <p className="text-sm text-muted-foreground mt-1">Found trash? Pin it on the map with a quick photo.</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-secondary/20 flex items-center justify-center text-secondary shrink-0">
              <Leaf size={32} />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-lg text-foreground">2. Clean Up</h3>
              <p className="text-sm text-muted-foreground mt-1">Go to any active pin, clean the area, and snap an "after" photo.</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-accent/20 flex items-center justify-center text-accent shrink-0">
              <Trophy size={32} />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-lg text-foreground">3. Earn XP</h3>
              <p className="text-sm text-muted-foreground mt-1">Level up, unlock badges, and compete with schools & teams.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
