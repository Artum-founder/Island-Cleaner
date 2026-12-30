import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Building2, Camera, Code2, Gift, Leaf, School, Sparkles, UsersRound } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Splash } from "@/components/Splash";
import { DemoPlacePicker } from "@/components/DemoPlacePicker";
import { useAuth } from "@/contexts/AuthContext";
import { useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { NAME_IDEA, NEW_IDEA, REPOSITORY } from "@/lib/repository";
import { takeLoginStarted, takeNextPath } from "@/lib/storage";

const STEPS = [
  { icon: Camera, tint: "bg-secondary", title: "Snap it", text: "Found trash? Take a photo and drop a pin. Your first 5 reports in 24 hours earn 25 XP each." },
  { icon: Sparkles, tint: "bg-primary", title: "Clean it", text: "Pick a spot, clean it and take an after photo. Three people confirm it and you get your XP." },
  { icon: Gift, tint: "bg-accent", title: "Cash it in", text: "Every XP is a point in your pocket. Trade them for discounts and products from businesses that back the clean-up." },
];

const FOR = [
  { icon: UsersRound, title: "You and your friends", text: "Clean your street, beach or hiking trail, at home or on holiday. Start a team and climb the ranking of your city." },
  { icon: School, title: "Schools", text: "Pupils join under the school's name, teachers approve them, and everyone sees what the school has earned together." },
  { icon: Building2, title: "Partner businesses", text: "Put up your QR code, offer a discount or a product and welcome the people who keep your neighbourhood shining." },
];

export default function Home() {
  const { isAuthenticated, isLoading, login, logout } = useAuth();
  const { isDemoMode } = useDemo();
  const [picking, setPicking] = useState(false);
  const [, setLocation] = useLocation();
  const { data: profile } = useMyProfile();
  const playing = isAuthenticated || isDemoMode;
  const unfinished = !isDemoMode && profile?.onboarded === false;

  // Only someone who has just signed in is moved on; every other visit starts here.
  useEffect(() => {
    if (isLoading || !isAuthenticated || !takeLoginStarted()) return;
    setLocation(takeNextPath() ?? "/map", { replace: true });
  }, [isLoading, isAuthenticated, setLocation]);

  if (isLoading) return <Splash />;

  const enter = () => setLocation(isDemoMode ? "/map" : unfinished ? "/welcome" : (takeNextPath() ?? "/map"));
  const enterLabel = isDemoMode ? "Back to the demo" : unfinished ? "Finish signing up" : "Open the map";

  return (
    <div className="h-full overflow-y-auto overflow-x-hidden overscroll-contain bg-background">
      <section className="relative min-h-full flex flex-col bg-emerald-950 text-white overflow-hidden">
        <img src={`${import.meta.env.BASE_URL}images/hero-bg.webp`} alt="" className="absolute inset-0 w-full h-full object-cover object-[45%_50%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-emerald-950 via-emerald-950/45 to-emerald-950/10" />
        <div
          className="relative flex-1 flex flex-col justify-end max-w-5xl w-full mx-auto px-6"
          style={{ paddingTop: "calc(24px + env(safe-area-inset-top, 0px))", paddingBottom: "calc(24px + env(safe-area-inset-bottom, 0px))" }}
        >
          <motion.div initial={{ y: 20 }} animate={{ y: 0 }} transition={{ duration: 0.5, ease: "easeOut" }}>
            <img src={`${import.meta.env.BASE_URL}images/logo-mark.webp`} alt="" className="w-20 h-20 md:w-28 md:h-28 rounded-3xl border-4 border-white shadow-xl rotate-3 mb-5" />
            <Link href="/build" data-testid="link-build" className="min-h-11 mb-2 flex w-fit items-center">
              <span className="rounded-full bg-amber-300 text-amber-950 text-sm font-bold px-3.5 py-1.5">Developer? Help us build it</span>
            </Link>
            <h1 className="text-[clamp(3.4rem,17vw,8rem)] font-display font-black leading-[0.9]">
              Island<br /><span className="text-green-400">Cleaner</span>
            </h1>
            <a href={NAME_IDEA} target="_blank" rel="noopener noreferrer" data-testid="link-name-idea" className="min-h-11 mt-1 flex w-fit items-center text-amber-300 text-sm md:text-base font-bold underline">
              Got a better name? We're all ears 👂
            </a>
            <p className="text-lg md:text-2xl text-white/90 font-medium mt-1 mb-6 max-w-xl leading-snug">
              Pick up what others dropped. Cash in your good karma for discounts and goodies from our partner businesses. Any island, any coast, any city.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 sm:max-w-lg">
              {playing ? (
                <Button onClick={enter} size="lg" className="sm:flex-1" data-testid="button-enter">{enterLabel}</Button>
              ) : (
                <>
                  <Button onClick={login} size="lg" className="sm:flex-1" data-testid="button-sign-up">Join free</Button>
                  <Button onClick={() => setPicking(true)} size="lg" variant="outline" data-testid="button-try-demo" className="sm:flex-1 bg-white/15 border-white/35 text-white hover:bg-white/25">
                    Try it first
                  </Button>
                </>
              )}
            </div>
            {!playing && (
              <Link href="/map" data-testid="link-public-map" className="min-h-11 mt-1.5 mr-5 inline-flex items-center text-white text-sm font-bold underline">
                See the trash map
              </Link>
            )}
            {isAuthenticated ? (
              <button onClick={logout} data-testid="button-sign-out" className="min-h-11 mt-1.5 text-white/85 text-sm font-bold underline">
                Sign out
              </button>
            ) : (
              <button onClick={login} data-testid="button-sign-in" className="min-h-11 mt-1.5 text-white/85 text-sm">
                Already playing? <span className="font-bold underline">Sign in</span>
              </button>
            )}
          </motion.div>
        </div>
      </section>

      <DemoPlacePicker open={picking} onClose={() => setPicking(false)} onPicked={() => setLocation("/map")} />

      <section className="max-w-5xl mx-auto px-6 py-14 md:py-20">
        <h2 className="text-3xl md:text-5xl font-display font-black mb-8 max-w-[16ch] leading-[1.05]">From litter to loot in three steps</h2>
        <ol className="relative space-y-8 md:space-y-0 md:grid md:grid-cols-3 md:gap-8">
          <span aria-hidden className="absolute left-7 top-4 bottom-20 border-l-[3px] border-dashed border-border md:left-4 md:right-1/3 md:top-7 md:bottom-auto md:border-l-0 md:border-t-[3px]" />
          {STEPS.map((s) => (
            <li key={s.title} className="relative flex md:block gap-5">
              <span className={`w-14 h-14 rounded-2xl ${s.tint} text-white flex items-center justify-center shrink-0 ring-8 ring-background`}><s.icon size={26} /></span>
              <div className="md:mt-5"><h3 className="text-xl font-extrabold">{s.title}</h3><p className="text-muted-foreground mt-1 leading-relaxed">{s.text}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-secondary/10">
        <div className="max-w-5xl mx-auto px-6 py-14 md:py-20 md:grid md:grid-cols-[1fr_1.5fr] md:gap-14">
          <h2 className="text-3xl md:text-4xl font-display font-black mb-6 leading-tight">Anyone with a phone and a bag</h2>
          <ul className="divide-y divide-sky-200">
            {FOR.map((f) => (
              <li key={f.title} className="py-5 first:pt-0 flex gap-4">
                <f.icon size={26} className="text-sky-700 shrink-0 mt-0.5" />
                <div><h3 className="text-lg font-extrabold">{f.title}</h3><p className="text-muted-foreground mt-1 leading-relaxed">{f.text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-[2rem] bg-emerald-950 text-white p-6 md:p-12">
          <Leaf size={34} className="text-green-400 mb-4" />
          <h2 className="text-3xl md:text-4xl font-display font-black leading-tight max-w-[18ch]">Do you collect, recycle or protect?</h2>
          <p className="text-white/80 mt-3 mb-6 max-w-[55ch] leading-relaxed">
            Trash collectors, recyclers, environmental groups, schools and local government can see open spots and register an organisation. Businesses that want to reward them are welcome too.
          </p>
          <Link href="/environment" data-testid="link-environment" className={buttonClass("primary", "md", "w-full sm:w-auto")}>See how it works for you</Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-14" data-testid="section-developers">
        <div className="rounded-[2rem] border-[3px] border-dashed border-amber-300 bg-amber-50 text-amber-950 p-6 md:p-12">
          <Code2 size={34} className="mb-4" />
          <p className="text-sm font-bold mb-1">Under development</p>
          <h2 className="text-3xl md:text-4xl font-display font-black leading-tight max-w-[20ch]">Developer? Build it with us, just for the fun of it.</h2>
          <p className="mt-3 mb-6 max-w-[55ch] leading-relaxed">
            Make your own copy on GitHub, build a feature you would like to see and send it back to share it. Or simply say hello and we create something together.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link href="/build" data-testid="link-how-to-build" className={buttonClass("primary", "md", "w-full sm:w-auto")}>How to join in</Link>
            <a href={REPOSITORY} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "md", "w-full sm:w-auto")}>Open on GitHub</a>
          </div>
          <a href={NEW_IDEA} target="_blank" rel="noopener noreferrer" className="min-h-11 mt-2 inline-flex items-center text-sm font-bold underline">
            Say hello or share an idea
          </a>
        </div>
      </section>

      <footer className="border-t border-border px-6 pt-5 text-sm" style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}>
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-x-6">
          <p className="font-display font-extrabold text-green-700">Island Cleaner</p>
          <nav className="flex gap-5 font-bold text-muted-foreground">
            <Link href="/about" className="min-h-11 flex items-center">About</Link>
            <Link href="/build" className="min-h-11 flex items-center">Help build</Link>
            <Link href="/environment" className="min-h-11 flex items-center">Organisations</Link>
            <button onClick={playing ? enter : login} className="min-h-11">{playing ? "Open app" : "Sign in"}</button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
