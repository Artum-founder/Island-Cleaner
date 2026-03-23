import React from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useLocation, Link } from "wouter";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { motion } from "framer-motion";
import { useDemo } from "@/contexts/DemoContext";
import {
  Loader2, Leaf, MapPin, Trophy, Recycle, School, Globe,
  Building2, Mail, Info, ExternalLink, FlaskConical
} from "lucide-react";

const PARTNERS = [
  {
    category: "Waste Management",
    desc: "Partner with us and be seen by thousands of island-wide users committed to a cleaner Mauritius.",
  },
  {
    category: "Environmental NGO",
    desc: "Align your brand with one of the most impactful grassroots clean-up movements in the Indian Ocean.",
  },
  {
    category: "Tourism & Hospitality",
    desc: "Show your guests that your business cares about the island they travelled to enjoy.",
  },
];

export default function Home() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const { isDemoMode, enterDemoMode } = useDemo();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && (isAuthenticated || isDemoMode)) {
      setLocation("/map");
    }
  }, [isLoading, isAuthenticated, isDemoMode, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  if (isAuthenticated || isDemoMode) return null;

  const handleTryDemo = () => {
    enterDemoMode();
    setLocation("/map");
  };

  return (
    <div className="min-h-screen relative flex flex-col overflow-x-hidden bg-foreground">
      {/* Hero Background */}
      <div className="absolute inset-0 z-0 h-screen">
        <img
          src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
          alt="Mauritius coastline"
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-background" />
      </div>

      {/* Hero */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 text-center max-w-4xl mx-auto w-full min-h-screen">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="flex flex-col items-center"
        >
          <div className="w-32 h-32 md:w-40 md:h-40 bg-white p-2 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] mb-8 transform rotate-3">
            <img
              src={`${import.meta.env.BASE_URL}images/logo.png`}
              className="w-full h-full rounded-2xl object-cover"
              alt="Clean Mauritius Logo"
            />
          </div>

          <h1 className="text-5xl md:text-7xl font-display font-black text-white drop-shadow-2xl mb-6 tracking-tight">
            Clean <span className="text-primary brightness-125">Mauritius</span>
          </h1>

          <p className="text-lg md:text-2xl text-white/90 font-medium mb-12 max-w-xl drop-shadow-lg leading-relaxed">
            Turn trash pickup into an island-wide game. Report spots, clean them up, earn XP, and become a local legend.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <Button
              onClick={login}
              size="lg"
              className="text-xl md:text-2xl px-12 py-6 rounded-3xl shadow-[0_0_40px_rgba(34,197,94,0.5)] hover:scale-105 animate-pulse-slow"
            >
              Play & Save The Island
            </Button>

            <Button
              onClick={handleTryDemo}
              size="lg"
              variant="outline"
              className="text-lg px-8 py-6 rounded-3xl bg-white/10 border-white/30 text-white hover:bg-white/20 backdrop-blur-sm gap-2"
            >
              <FlaskConical size={20} /> Try Demo First
            </Button>
          </div>

          <p className="text-white/50 text-sm mt-4 max-w-xs">
            Demo mode lets you explore everything with temporary session data — no account needed.
          </p>

          <Link href="/about">
            <button className="flex items-center gap-2 text-white/60 hover:text-white/90 font-semibold transition-colors text-sm mt-8">
              <Info size={15} /> Learn More
            </button>
          </Link>
        </motion.div>
      </div>

      {/* How It Works */}
      <div className="relative z-10 bg-background/98 backdrop-blur-xl border-t border-white/10 p-8 md:p-14">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-display font-black text-center mb-10 text-foreground">
            How It Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/15 flex items-center justify-center text-primary shrink-0">
                <MapPin size={32} />
              </div>
              <div className="text-left">
                <h3 className="font-bold text-lg text-foreground">1. Spot & Report</h3>
                <p className="text-sm text-muted-foreground mt-1">Found trash? Pin it on the map with a quick photo and GPS. Earn 25 XP instantly.</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-secondary/15 flex items-center justify-center text-secondary shrink-0">
                <Leaf size={32} />
              </div>
              <div className="text-left">
                <h3 className="font-bold text-lg text-foreground">2. Clean Up</h3>
                <p className="text-sm text-muted-foreground mt-1">Go to any active pin, clean the area, and snap an "after" photo. The community verifies it.</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-accent/20 flex items-center justify-center text-accent shrink-0">
                <Trophy size={32} />
              </div>
              <div className="text-left">
                <h3 className="font-bold text-lg text-foreground">3. Earn XP</h3>
                <p className="text-sm text-muted-foreground mt-1">Level up, unlock achievement badges, and compete with schools and teams island-wide.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Who Is It For */}
      <div className="relative z-10 bg-muted/30 py-14 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-display font-black text-center mb-10 text-foreground">
            Built for Everyone on the Island
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: <School size={28} />, title: "Schools & Students", desc: "Compete class vs class, earn badges, and make environmental education hands-on and fun." },
              { icon: <Globe size={28} />, title: "Communities", desc: "Village groups and neighbourhood associations track their area and organise cleanup days together." },
              { icon: <Recycle size={28} />, title: "Tourists & Visitors", desc: "Give back to the island you love. Scan a QR code at your hotel or beach and start helping in minutes." },
            ].map((item) => (
              <div key={item.title} className="bg-card rounded-2xl p-6 shadow-sm border border-border flex flex-col gap-3">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">{item.icon}</div>
                <h3 className="font-bold text-lg">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sponsorship / Partners */}
      <div id="partners" className="relative z-10 bg-background py-16 px-6 border-t border-border">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 font-bold px-4 py-2 rounded-full text-sm uppercase tracking-widest mb-4 border border-amber-200">
              <Building2 size={16} /> Partner with Us
            </div>
            <h2 className="text-2xl md:text-4xl font-display font-black text-foreground mb-4">
              Support a Cleaner Mauritius
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-base leading-relaxed">
              We are actively looking for sponsors and partners — waste management companies, environmental organisations, tourism businesses, hotels, and government bodies. Together we can scale this movement island-wide.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-10">
            {PARTNERS.map((p, i) => (
              <div
                key={i}
                className="border-2 border-dashed border-border rounded-2xl p-6 flex flex-col items-center text-center gap-3 hover:border-primary/40 hover:bg-primary/3 transition-all"
              >
                <div className="w-20 h-20 bg-muted rounded-xl flex items-center justify-center text-muted-foreground text-xs font-bold uppercase tracking-wider">
                  Your Logo
                </div>
                <div className="text-xs font-bold text-primary uppercase tracking-wider">{p.category}</div>
                <p className="text-sm text-muted-foreground leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>

          <div className="bg-gradient-to-br from-primary/8 to-green-50 border border-primary/20 rounded-3xl p-8 md:p-10 flex flex-col md:flex-row items-center gap-6 md:gap-10">
            <div className="flex-1">
              <h3 className="text-xl md:text-2xl font-display font-black mb-3">Interested in Partnering?</h3>
              <p className="text-muted-foreground leading-relaxed text-sm md:text-base">
                Partners receive brand visibility on the app and QR posters, a dedicated organisation profile, impact reports showing spots cleaned in your name, and the ability to sponsor XP rewards for specific cleanup challenges.
              </p>
            </div>
            <a
              href="mailto:hello@cleanmauritius.mu"
              className="shrink-0 flex items-center gap-2 bg-primary text-primary-foreground font-bold px-6 py-3 rounded-2xl hover:opacity-90 transition-opacity shadow-lg shadow-primary/25"
            >
              <Mail size={18} /> Contact Us
            </a>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 bg-foreground text-white/60 py-8 px-6 text-center text-sm">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="font-semibold text-white/80">Clean Mauritius — Turn action into impact.</p>
          <div className="flex items-center gap-6">
            <Link href="/about" className="hover:text-white transition-colors flex items-center gap-1">
              <Info size={14} /> About
            </Link>
            <a href="mailto:hello@cleanmauritius.mu" className="hover:text-white transition-colors flex items-center gap-1">
              <Mail size={14} /> Contact
            </a>
            <button onClick={login} className="hover:text-white transition-colors flex items-center gap-1">
              <ExternalLink size={14} /> Sign In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
