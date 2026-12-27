import { Router, type IRouter, type Request, type Response } from "express";
import { GetCurrentAuthUserResponse } from "@workspace/api-zod";
import { db, usersTable } from "@workspace/db";
import { clearSession, createSession, getSessionId, SESSION_COOKIE, SESSION_TTL } from "../lib/auth";
import { supabaseAnonKey, supabaseUrl } from "../lib/supabase";

/**
 * Accounts are Supabase accounts, so other apps in the same project can share them. The browser
 * gets a code by email directly from Supabase, then trades the result for our cookie.
 */
const router: IRouter = Router();

function getSafeReturnTo(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/";
  }
  return value;
}

router.get("/auth/user", (req: Request, res: Response) => {
  res.json(
    GetCurrentAuthUserResponse.parse({
      user: req.isAuthenticated() ? req.user : null,
    }),
  );
});

router.get("/auth/config", (_req: Request, res: Response) => {
  res.json({ url: supabaseUrl(), anonKey: supabaseAnonKey() });
});

router.post("/auth/session", async (req: Request, res: Response) => {
  const token = typeof req.body?.accessToken === "string" ? req.body.accessToken : "";
  if (!token) {
    res.status(400).json({ error: "Missing sign-in token" });
    return;
  }
  // Supabase itself says whose token this is.
  const response = await fetch(`${supabaseUrl()}/auth/v1/user`, {
    headers: { apikey: supabaseAnonKey(), Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  });
  const account = response.ok
    ? ((await response.json()) as { id?: string; email?: string; email_confirmed_at?: string })
    : null;
  if (!account?.id || !account.email || !account.email_confirmed_at) {
    res.status(401).json({ error: "That sign-in did not work, ask for a new code" });
    return;
  }

  const email = account.email.toLowerCase();
  const [user] = await db
    .insert(usersTable)
    .values({ id: account.id, email })
    .onConflictDoUpdate({ target: usersTable.id, set: { email } })
    .returning();

  const sid = await createSession({
    user: { id: account.id, email, firstName: null, lastName: null, profileImageUrl: user.profileImageUrl },
  });
  res.cookie(SESSION_COOKIE, sid, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL,
  });
  res.json({ success: true });
});

router.get("/login", (req: Request, res: Response) => {
  res.redirect(`/signin?returnTo=${encodeURIComponent(getSafeReturnTo(req.query.returnTo))}`);
});

router.get("/logout", async (req: Request, res: Response) => {
  await clearSession(res, getSessionId(req));
  res.redirect("/");
});

export default router;
