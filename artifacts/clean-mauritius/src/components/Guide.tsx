import { useState } from "react";
import { Camera, Gift, Globe, Lock, School, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { Sheet } from "@/components/Sheet";
import { Button } from "@/components/ui/Button";
import { useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";

const HOW: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Camera, title: "Report trash", text: "Tap Report, take a photo and check the pin. If the pin is wrong, paste the location from your maps app." },
  { icon: Sparkles, title: "Clean it up", text: "Tap a pin on the map, clean the spot and send an after photo." },
  { icon: ShieldCheck, title: "Confirm each other", text: "When 3 other people confirm a cleanup, the cleaner gets XP." },
  { icon: Gift, title: "Use your points", text: "XP gives you points for discounts and products from partner businesses." },
];

const PRIVACY: { icon: LucideIcon; title: string; items: string[] }[] = [
  { icon: Globe, title: "Public: anyone can see it, even without an account", items: [
    "Trash pins: their photos, exact location, title and details",
    "Cleanup photos, with the cleaner's name and picture",
    "Your nickname, profile picture, XP, level, cleanups and team",
    "Which city and country rankings you appear in",
  ] },
  { icon: Lock, title: "Private", items: [
    "Your email: only you and the app's admin",
    "Your home spot: only you",
    "Your reward codes: you, and the business you show them to",
  ] },
  { icon: School, title: "Your school or organisation", items: [
    "If you ask to join, its admin sees your name and picture to approve you",
    "It sees totals, such as how many members it has and their points together",
    "It does not see your email or home spot through the app",
    "Anything public above, it can see like anyone else",
  ] },
];

function GuideContent() {
  return (
    <div className="space-y-6">
      <p className="leading-relaxed">Island Cleaner is a free map for picking up trash together.</p>
      <ol className="space-y-4">
        {HOW.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3">
            <Icon size={22} className="text-green-700 shrink-0 mt-0.5" />
            <div><h3 className="font-bold leading-tight">{title}</h3><p className="text-sm text-muted-foreground mt-0.5">{text}</p></div>
          </li>
        ))}
      </ol>
      {PRIVACY.map(({ icon: Icon, title, items }) => (
        <section key={title} className="rounded-2xl bg-muted/60 p-4">
          <h3 className="font-bold flex gap-2 leading-snug"><Icon size={18} className="shrink-0 mt-0.5" /> {title}</h3>
          <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">{items.map((i) => <li key={i}>{i}</li>)}</ul>
        </section>
      ))}
      <p className="text-sm text-muted-foreground">Please keep faces, number plates and the inside of homes out of your photos. The admin can remove any report.</p>
    </div>
  );
}

export function GuideSheet({ open, onClose, action = "Close" }: { open: boolean; onClose: () => void; action?: string }) {
  return (
    <Sheet open={open} onClose={onClose} title="How it works" tall>
      <GuideContent />
      <Button className="w-full mt-6" onClick={onClose} data-testid="button-close-guide">{action}</Button>
    </Sheet>
  );
}

const seenKey = (userId: string) => `cm_guide_seen_${userId}`;

function wasSeen(userId: string) {
  try { return localStorage.getItem(seenKey(userId)) === "true"; } catch { return false; }
}

/** Opens by itself the first time someone is signed in on this device. */
export function WelcomeGuide() {
  const { isDemoMode } = useDemo();
  const { data: profile } = useMyProfile();
  const [closed, setClosed] = useState(false);
  const open = !isDemoMode && !closed && !!profile?.onboarded && !wasSeen(profile.id);
  const close = () => {
    try { if (profile) localStorage.setItem(seenKey(profile.id), "true"); } catch {}
    setClosed(true);
  };
  return <GuideSheet open={open} onClose={close} action="Got it" />;
}
