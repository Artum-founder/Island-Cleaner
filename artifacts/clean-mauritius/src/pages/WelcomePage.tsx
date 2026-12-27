import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetMyProfileQueryKey, useCompleteOnboarding, type CityResult,
} from "@workspace/api-client-react";
import { ArrowLeft, Building2, Hand, MapPin, School, User, Users, type LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { CitySearch, CountrySelect } from "@/components/LocationPicker";
import { PartnerPicker } from "@/components/PartnerPicker";
import { Splash } from "@/components/Splash";
import { useAuth } from "@/contexts/AuthContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { toast } from "@/hooks/use-toast";
import { guessCountry } from "@/lib/countries";
import { clearReferralCode, getReferralCode, takeNextPath } from "@/lib/storage";

type Role = "solo" | "member" | "admin";

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Hand, title: "What should we call you?", text: "This is the name people see next to your cleanups." },
  { icon: MapPin, title: "Where do you clean?", text: "We open your map here and show you rewards nearby." },
  { icon: Users, title: "Who are you cleaning with?", text: "You can change this later in your profile." },
];

function RoleOption({ icon: Icon, title, text, active, onClick, testId, children }: {
  icon: LucideIcon; title: string; text: string; active: boolean; onClick: () => void; testId: string; children?: ReactNode;
}) {
  return (
    <div className={`rounded-3xl border-2 bg-card transition-colors ${active ? "border-primary" : "border-border"}`}>
      <button type="button" data-testid={testId} aria-pressed={active} onClick={onClick} className="w-full p-4 flex items-center gap-4 text-left">
        <span className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${active ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`}>
          <Icon size={24} />
        </span>
        <span>
          <span className="font-bold block leading-tight">{title}</span>
          <span className="text-sm text-muted-foreground block mt-0.5 leading-snug">{text}</span>
        </span>
      </button>
      {active && children && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

export default function WelcomePage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const { data: profile, isLoading } = useMyProfile();

  const [step, setStep] = useState(0);
  const [name, setName] = useState<string | null>(null);
  const [countryCode, setCountryCode] = useState(guessCountry);
  const [city, setCity] = useState<CityResult | null>(null);
  const [role, setRole] = useState<Role>("solo");
  const [joinPartnerId, setJoinPartnerId] = useState<number | null>(null);
  const finished = useRef(false);

  const { mutate, isPending } = useCompleteOnboarding({
    mutation: {
      onSuccess: (updated) => {
        finished.current = true;
        clearReferralCode();
        queryClient.setQueryData(getGetMyProfileQueryKey(), updated);
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
        const next = takeNextPath();
        setLocation(role === "admin" ? "/partner" : (next ?? "/map"), { replace: true });
        toast({
          title: `Welcome, ${updated.displayName}!`,
          description:
            role === "member" && joinPartnerId
              ? "Your organisation's admin will confirm your membership."
              : "Your first report earns 25 points.",
        });
      },
      onError: (err) => toast({ title: "Could not finish sign-up", description: err.message, variant: "destructive" }),
    },
  });

  const alreadyDone = profile?.onboarded === true;
  useEffect(() => {
    if (alreadyDone && !finished.current) setLocation("/map", { replace: true });
  }, [alreadyDone, setLocation]);

  if (isLoading || alreadyDone) return <Splash />;

  const displayName = (name ?? profile?.displayName ?? "").slice(0, 40);
  const ready = [displayName.trim().length >= 2, !!countryCode && !!city, true][step];

  const next = () => {
    if (!ready || isPending) return;
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    if (!city) return;
    mutate({
      data: {
        displayName: displayName.trim(),
        countryCode,
        city: city.name,
        cityLat: city.latitude,
        cityLng: city.longitude,
        referralCode: getReferralCode()?.slice(0, 20) || undefined,
        joinPartnerId: role === "member" && joinPartnerId ? joinPartnerId : undefined,
      },
    });
  };

  const { icon: StepIcon, title, text } = STEPS[step];

  return (
    <div
      className="flex flex-col bg-gradient-to-b from-secondary/15 via-background to-background"
      style={{ height: "100dvh", paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <div className="shrink-0 h-16 px-3 flex items-center gap-3 max-w-lg w-full mx-auto">
        {step > 0 ? (
          <button onClick={() => setStep(step - 1)} aria-label="Back" data-testid="button-back" className="w-11 h-11 rounded-full bg-card flex items-center justify-center shadow-sm">
            <ArrowLeft size={20} />
          </button>
        ) : (
          <Link href="/" aria-label="What is Island Cleaner?" data-testid="link-home">
            <img src={`${import.meta.env.BASE_URL}images/logo-mark.webp`} alt="Island Cleaner" className="w-11 h-11 rounded-xl" />
          </Link>
        )}
        <div className="flex-1 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step + 1} aria-label="Sign-up progress">
          {STEPS.map((s, i) => (
            <span key={s.title} className="h-2 flex-1 rounded-full bg-foreground/10 overflow-hidden">
              <span className="block h-full bg-primary rounded-full origin-left transition-transform duration-500" style={{ transform: `scaleX(${i <= step ? 1 : 0})` }} />
            </span>
          ))}
        </div>
        {step === 0 ? (
          <button onClick={logout} data-testid="button-sign-out" className="min-h-11 px-2 text-sm font-bold text-muted-foreground">Sign out</button>
        ) : (
          <span className="text-sm font-bold text-muted-foreground px-2">{step + 1} of 3</span>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <motion.div key={step} initial={{ x: 24 }} animate={{ x: 0 }} transition={{ duration: 0.25, ease: "easeOut" }} className="max-w-lg mx-auto px-5 pt-5 pb-8">
          <div className="w-16 h-16 rounded-3xl bg-secondary text-white flex items-center justify-center -rotate-6 shadow-lg mb-5">
            <StepIcon size={30} />
          </div>
          <h1 className="text-3xl font-display font-black leading-tight">{title}</h1>
          <p className="text-muted-foreground mt-2 mb-6">{text}</p>

          {step === 0 && (
            <form onSubmit={(e) => { e.preventDefault(); next(); }}>
              <Label htmlFor="display-name">Your name or nickname</Label>
              <Input
                id="display-name"
                data-testid="input-display-name"
                value={displayName}
                maxLength={40}
                autoComplete="nickname"
                enterKeyHint="next"
                onChange={(e) => setName(e.target.value)}
              />
            </form>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <Label>Country</Label>
                <CountrySelect value={countryCode} onChange={(c) => { setCountryCode(c); setCity(null); setJoinPartnerId(null); }} />
              </div>
              <div>
                <Label>City</Label>
                <CitySearch key={countryCode} countryCode={countryCode} value={city} onChange={setCity} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <RoleOption testId="option-role-solo" icon={User} title="Just me" text="Start cleaning straight away." active={role === "solo"} onClick={() => setRole("solo")} />
              <RoleOption testId="option-role-member" icon={School} title="I'm part of a school or organisation" text="Their admin confirms you, and your points count for the group too." active={role === "member"} onClick={() => setRole("member")}>
                <PartnerPicker countryCode={countryCode} value={joinPartnerId} onChange={setJoinPartnerId} />
              </RoleOption>
              <RoleOption testId="option-role-admin" icon={Building2} title="I run a school, business or environmental organisation" text="Finish here, then request your admin account." active={role === "admin"} onClick={() => setRole("admin")} />
            </div>
          )}
        </motion.div>
      </div>

      <div className="shrink-0 border-t border-border bg-card px-5 pt-3" style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom, 0px))" }}>
        <Button onClick={next} disabled={!ready} isLoading={isPending} data-testid="button-next" className="w-full max-w-lg mx-auto flex">
          {step < 2 ? "Continue" : role === "admin" ? "Continue to my organisation" : "Start cleaning"}
        </Button>
      </div>
    </div>
  );
}
