import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { getGetPartnerByCodeQueryKey, useGetPartnerByCode } from "@workspace/api-client-react";
import { Camera, Gift, Sparkles, TicketX } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Splash } from "@/components/Splash";
import { useAuth } from "@/contexts/AuthContext";
import { useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { PARTNER_TYPES } from "@/lib/partners";
import { setReferralCode } from "@/lib/storage";

export default function JoinPage({ code }: { code: string }) {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const { isDemoMode, enterDemoMode } = useDemo();
  const { data: profile, isLoading: profileLoading } = useMyProfile();
  const { data: partner, isLoading, error, refetch } = useGetPartnerByCode(code, {
    query: { queryKey: getGetPartnerByCodeQueryKey(code), retry: false },
  });

  const signedIn = isAuthenticated && !isDemoMode;
  const settled = !isLoading && !authLoading && !profileLoading;

  useEffect(() => {
    if (!settled) return;
    if (partner && !profile?.onboarded) setReferralCode(partner.referralCode);
    if (signedIn) setLocation("/map", { replace: true });
  }, [settled, partner, profile?.onboarded, signedIn, setLocation]);

  if (!settled || signedIn) return <Splash />;

  const tryFirst = () => {
    enterDemoMode("mauritius");
    setLocation("/map");
  };
  const offline = !!error && (error as { status?: number }).status !== 404;
  const Icon = partner ? PARTNER_TYPES[partner.type].icon : TicketX;

  return (
    <div className="h-full overflow-y-auto overscroll-contain flex flex-col bg-background">
      <div className="relative flex-1 min-h-[230px] bg-secondary overflow-hidden">
        <img src={`${import.meta.env.BASE_URL}images/hero-bg.webp`} alt="" className="absolute inset-0 w-full h-full object-cover object-[60%_40%]" />
      </div>

      <div className="relative -mt-9 bg-card rounded-t-[2rem] px-6 pt-14 shadow-2xl" style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}>
        <div className="absolute -top-10 left-6 flex">
          <img src={`${import.meta.env.BASE_URL}images/logo-mark.webp`} alt="Island Cleaner" className="w-20 h-20 rounded-3xl border-4 border-card shadow-lg" />
          <span className="w-20 h-20 -ml-3 rounded-3xl border-4 border-card bg-accent text-white flex items-center justify-center shadow-lg rotate-6">
            <Icon size={34} />
          </span>
        </div>

        <div className="max-w-md mx-auto">
          {partner ? (
            <>
              <h1 className="text-3xl font-display font-black leading-tight" data-testid="text-invite">
                {partner.name} invited you
              </h1>
              <p className="text-muted-foreground mt-2 leading-relaxed">
                Join Island Cleaner, pick up litter around {partner.city} and swap your points for local rewards.
              </p>
              <ol className="my-5 grid grid-cols-3 gap-2 text-center text-sm font-bold">
                {[
                  { icon: Camera, label: "Snap trash", tint: "bg-secondary/10 text-sky-700" },
                  { icon: Sparkles, label: "Clean it up", tint: "bg-primary/10 text-green-700" },
                  { icon: Gift, label: "Get rewards", tint: "bg-accent/15 text-amber-700" },
                ].map((s) => (
                  <li key={s.label} className={`rounded-2xl py-3 flex flex-col items-center gap-1.5 ${s.tint}`}>
                    <s.icon size={22} /> {s.label}
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-display font-black leading-tight">
                {offline ? "We could not check this invite" : "This invite is not active"}
              </h1>
              <p className="text-muted-foreground mt-2 mb-5 leading-relaxed">
                {offline
                  ? "Your connection may have dropped. Try again, or sign up without the invite."
                  : "The code may be mistyped or no longer in use. You can still join and start cleaning."}
              </p>
              {offline && (
                <Button variant="outline" className="w-full mb-3" onClick={() => refetch()} data-testid="button-retry">Try again</Button>
              )}
            </>
          )}

          <Button size="lg" className="w-full" onClick={login} data-testid="button-sign-up">Join free</Button>
          <div className="flex justify-center mt-1 text-sm">
            <button onClick={tryFirst} data-testid="button-try-demo" className={buttonClass("ghost", "sm")}>Look around first</button>
            <Link href="/about" className={buttonClass("ghost", "sm")}>What is this?</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
