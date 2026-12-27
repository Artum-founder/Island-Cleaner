import { useEffect, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";

type Config = { url: string; anonKey: string };

/** Calls the sign-in service straight from the browser, so its limits apply per person. */
async function supabaseAuth(path: "otp" | "verify", body: object) {
  const config = (await (await fetch("/api/auth/config")).json()) as Config;
  const response = await fetch(`${config.url}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: config.anonKey, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    if (response.status === 429) throw new Error("Too many tries. Wait a few minutes, then try again.");
    throw new Error(path === "otp"
      ? "We could not send a code to that address. Check it and try again."
      : "That code did not work. Check it, or ask for a new one.");
  }
  return response.json();
}

function returnTo() {
  const value = new URLSearchParams(window.location.search).get("returnTo") ?? "/";
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/";
}

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err instanceof TypeError ? "No connection. Try again." : (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () => run(async () => {
    await supabaseAuth("otp", { email: email.trim(), create_user: true });
    setSent(true);
    setCode("");
    setWait(60);
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!sent) {
      void sendCode();
      return;
    }
    void run(async () => {
      const session = await supabaseAuth("verify", { type: "email", email: email.trim(), token: code });
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken: session.access_token }),
      });
      if (!response.ok) throw new Error("Sign-in did not finish. Ask for a new code.");
      // A full load so the whole app sees the new session.
      window.location.replace(returnTo());
    });
  };

  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-gradient-to-b from-secondary/15 via-background to-background">
      <div className="max-w-sm mx-auto px-5 py-10">
        <Link href="/" aria-label="Back to the start" data-testid="link-home" className="inline-block mb-6">
          <img src={`${import.meta.env.BASE_URL}images/logo-mark.webp`} alt="Island Cleaner" className="w-14 h-14 rounded-2xl" />
        </Link>
        <h1 className="text-3xl font-display font-black leading-tight">{sent ? "Check your email" : "Join or sign in"}</h1>
        <p className="text-muted-foreground mt-2 mb-6 break-words">
          {sent ? `We sent a code to ${email.trim()}. Type it here. It can take a minute, and may be in spam.` : "We email you a code. No password needed."}
        </p>
        <form onSubmit={submit} className="space-y-4">
          {sent ? (
            <div>
              <Label htmlFor="code">Code from the email</Label>
              <Input id="code" data-testid="input-code" inputMode="numeric" autoComplete="one-time-code" value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 10))} />
            </div>
          ) : (
            <div>
              <Label htmlFor="email">Your email</Label>
              <Input id="email" data-testid="input-email" type="email" autoComplete="email" autoCapitalize="off" required value={email}
                onChange={(e) => setEmail(e.target.value)} />
            </div>
          )}
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <Button type="submit" size="lg" className="w-full gap-2" isLoading={busy} data-testid="button-sign-in"
            disabled={sent ? code.length < 6 : !email.includes("@")}>
            {sent ? "Sign in" : <><Mail size={18} /> Email me a code</>}
          </Button>
        </form>
        {sent && (
          <div className="flex justify-between gap-3 mt-4 text-sm font-bold">
            <button type="button" className="min-h-11 text-muted-foreground" onClick={() => { setSent(false); setError(""); }}>Change email</button>
            <button type="button" className="min-h-11 text-sky-700 disabled:text-muted-foreground" disabled={busy || wait > 0} onClick={sendCode}>
              {wait ? `Send again in ${wait}s` : "Send a new code"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
