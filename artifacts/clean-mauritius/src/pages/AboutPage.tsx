import React from "react";
import { motion } from "framer-motion";
import { Leaf, MapPin, Users, Trash2, Heart, Globe, Building2, Mail } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Link } from "wouter";
import { Button } from "@/components/ui/Button";

const fadeIn = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: "easeOut" },
};

export default function AboutPage() {
  return (
    <div className="h-full overflow-y-auto overscroll-contain">
    <div className="max-w-4xl mx-auto px-4 py-10 md:py-16 space-y-20 pb-16">

      {/* Hero */}
      <motion.section {...fadeIn} className="text-center space-y-6">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary font-bold px-4 py-2 rounded-full text-sm uppercase tracking-widest">
          <Leaf size={16} /> Our Mission
        </div>
        <h1 className="text-4xl md:text-6xl font-display font-black leading-tight text-foreground">
          Why Clean Mauritius<br />
          <span className="text-primary">Exists</span>
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          Mauritius is one of the most beautiful islands in the world — but it faces a growing trash crisis that threatens its beaches, reefs, and communities. We built this app because we believe every person on the island can be part of the solution.
        </p>
      </motion.section>

      {/* The Problem */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="space-y-6"
      >
        <h2 className="text-2xl md:text-3xl font-display font-black flex items-center gap-3">
          <Trash2 className="text-destructive shrink-0" size={32} /> The Trash Problem
        </h2>
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="p-6 border-l-4 border-l-destructive/60 space-y-3">
            <h3 className="font-bold text-lg">Scattered Across the Island</h3>
            <p className="text-muted-foreground leading-relaxed">
              From the northern beaches of Grand Baie to the southern cliffs of Gris Gris, litter accumulates in remote areas that rarely see official cleanup crews. Plastic bottles, food wrappers, and larger dumped waste are found along coastal roads, in forests, and on beaches visited daily by locals and tourists.
            </p>
          </Card>
          <Card className="p-6 border-l-4 border-l-orange-400/60 space-y-3">
            <h3 className="font-bold text-lg">Too Few Bins, Too Little Infrastructure</h3>
            <p className="text-muted-foreground leading-relaxed">
              Public trash bins are sparse outside of tourist hotspots. Many communities — especially inland villages and fishing communities — have no scheduled waste collection, or collection that is too infrequent. This leads to illegal dumping and trash that finds its way into waterways and the lagoon.
            </p>
          </Card>
          <Card className="p-6 border-l-4 border-l-yellow-400/60 space-y-3">
            <h3 className="font-bold text-lg">Impact on the Reef & Marine Life</h3>
            <p className="text-muted-foreground leading-relaxed">
              Mauritius is surrounded by one of the largest coral reef systems in the world. Plastic waste that washes into the ocean chokes marine life, damages coral, and affects the fishing industry that thousands of families depend on.
            </p>
          </Card>
          <Card className="p-6 border-l-4 border-l-primary/60 space-y-3">
            <h3 className="font-bold text-lg">A Collective Responsibility</h3>
            <p className="text-muted-foreground leading-relaxed">
              No single government body can solve this alone. It takes engaged citizens — children, adults, tourists, and local businesses — all working together to keep the island clean. That's why we built a tool that makes participation easy, fun, and rewarding.
            </p>
          </Card>
        </div>
      </motion.section>

      {/* Who We're For */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="space-y-6"
      >
        <h2 className="text-2xl md:text-3xl font-display font-black flex items-center gap-3">
          <Users className="text-secondary shrink-0" size={32} /> Who Is This For?
        </h2>
        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              emoji: "🏫",
              title: "Schools & Youth",
              desc: "Students earn XP and compete with other schools on the leaderboard. Teachers can create team accounts for classes, turning environmental action into a curriculum activity. Young people learn responsibility for their environment in a way that feels like a game.",
            },
            {
              emoji: "🏘️",
              title: "Local Communities",
              desc: "Village associations, neighbourhood groups, and fishing communities can register as teams. Together they can track their area's cleanliness, organise cleanup days, and get recognition for their collective effort — building a shared sense of pride.",
            },
            {
              emoji: "🌴",
              title: "Tourists & Visitors",
              desc: "Visitors who want to give back to the island they love can find spots near them, join a cleanup, and earn the 'Island Guest' badge. Participation is easy — just scan a QR code from a beach poster or hotel lobby and you're in.",
            },
          ].map((card) => (
            <Card key={card.title} className="p-6 flex flex-col gap-4 hover:shadow-md transition-shadow">
              <div className="text-5xl">{card.emoji}</div>
              <h3 className="font-bold text-lg">{card.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{card.desc}</p>
            </Card>
          ))}
        </div>
      </motion.section>

      {/* How It Works */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.5 }}
        className="bg-primary/5 border border-primary/20 rounded-3xl p-8 md:p-12 space-y-6"
      >
        <h2 className="text-2xl md:text-3xl font-display font-black flex items-center gap-3">
          <Globe className="text-primary shrink-0" size={32} /> How the App Works
        </h2>
        <div className="space-y-5 text-muted-foreground leading-relaxed">
          <p>
            <strong className="text-foreground">Report:</strong> Anyone who spots a trash problem can open the app, pin the location on the live map, take a photo, and rate its severity. Your report is instantly visible to the community, and you earn XP for alerting others.
          </p>
          <p>
            <strong className="text-foreground">Clean:</strong> Users browse the interactive map to find trash spots near them. When they clean one up, they snap an "after" photo as proof. Other community members then verify the cleanup by upvoting it — creating a trustworthy, crowd-sourced system.
          </p>
          <p>
            <strong className="text-foreground">Compete:</strong> XP accumulates to level up your profile. Unlock achievements like <em>City Guardian</em>, <em>Reef Champion</em>, and <em>Island Legend</em>. Compete on the global leaderboard or against your school, village, or team.
          </p>
          <p>
            <strong className="text-foreground">Government Ready:</strong> The data collected — GPS-tagged, photo-verified trash reports across the island — is designed to be shared with local authorities, giving them a real-time picture of where problems are worst and where cleanup efforts are working.
          </p>
        </div>
      </motion.section>

      {/* Sponsorship CTA */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="space-y-6"
      >
        <h2 className="text-2xl md:text-3xl font-display font-black flex items-center gap-3">
          <Heart className="text-pink-500 shrink-0" size={32} /> Support the Movement
        </h2>
        <p className="text-muted-foreground leading-relaxed max-w-2xl">
          Clean Mauritius is community-driven and open to partnerships. If your organisation cares about a cleaner island, we'd love to work with you. See the partnership section below for how to get involved.
        </p>
        <Link href="/#partners">
          <Button size="lg" className="rounded-2xl">
            <Building2 size={18} className="mr-2" /> Become a Partner
          </Button>
        </Link>
      </motion.section>

      {/* Contact */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.5 }}
        className="border-t border-border pt-10 flex flex-col md:flex-row items-center justify-between gap-6"
      >
        <div>
          <h3 className="font-bold text-xl mb-1">Get in Touch</h3>
          <p className="text-muted-foreground">Questions, ideas, or partnership enquiries?</p>
        </div>
        <a
          href="mailto:hello@cleanmauritius.mu"
          className="flex items-center gap-2 font-bold text-primary hover:underline text-lg"
        >
          <Mail size={20} /> hello@cleanmauritius.mu
        </a>
      </motion.section>

    </div>
    </div>
  );
}
