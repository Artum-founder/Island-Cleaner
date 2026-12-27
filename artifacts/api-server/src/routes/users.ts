import { Router, type IRouter } from "express";
import { randomBytes } from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { isAdmin } from "../lib/admin";
import { uploadedImageExists } from "../lib/images";
import { db, usersTable, achievementsTable, userAchievementsTable, teamsTable, partnersTable } from "@workspace/db";
import {
  GetMyProfileResponse,
  UpdateMyProfileBody,
  CompleteOnboardingBody,
  GetMyAchievementsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function loadProfile(userId: string) {
  const [row] = await db
    .select({ user: usersTable, teamName: teamsTable.name, membershipName: partnersTable.name })
    .from(usersTable)
    .leftJoin(teamsTable, eq(usersTable.teamId, teamsTable.id))
    .leftJoin(partnersTable, eq(usersTable.membershipPartnerId, partnersTable.id))
    .where(eq(usersTable.id, userId));
  if (!row) return null;
  const u = row.user;
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    profileImageUrl: u.profileImageUrl,
    xp: u.xp,
    level: u.level,
    totalCleanups: u.totalCleanups,
    totalReports: u.totalReports,
    streakDays: u.streakDays,
    teamId: u.teamId,
    teamName: row.teamName,
    createdAt: u.createdAt,
    // private fields, only returned to the owner
    homeLat: u.homeLat,
    homeLng: u.homeLng,
    onboarded: !!u.onboardedAt,
    countryCode: u.countryCode,
    city: u.city,
    cityLat: u.cityLat,
    cityLng: u.cityLng,
    points: Math.max(u.xp - u.pointsSpent, 0),
    membershipName: row.membershipName,
    membershipStatus: u.membershipStatus,
  };
}

async function ownProfile(userId: string) {
  const profile = await loadProfile(userId);
  if (!profile) return null;
  return GetMyProfileResponse.parse({ ...profile, isAdmin: await isAdmin(userId) });
}

router.get("/users/me", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await ownProfile(req.user.id);
  if (!profile) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(profile);
});

router.patch("/users/me", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = UpdateMyProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const d = parsed.data;
  if (d.profileImageUrl && !(await uploadedImageExists(d.profileImageUrl))) {
    res.status(400).json({ error: "Please upload the photo again" });
    return;
  }
  const updates = Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined));
  if (Object.keys(updates).length > 0) {
    await db.update(usersTable).set(updates).where(eq(usersTable.id, req.user.id));
  }
  res.json(await ownProfile(req.user.id));
});

router.post("/users/me/onboarding", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = CompleteOnboardingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please fill in your name, country and city" });
    return;
  }
  const d = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user.id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const updates: Partial<typeof usersTable.$inferInsert> = {
    displayName: d.displayName.trim(),
    countryCode: d.countryCode.toUpperCase(),
    city: d.city,
    cityLat: d.cityLat,
    cityLng: d.cityLng,
    onboardedAt: user.onboardedAt ?? new Date(),
  };
  if (!user.username) {
    const slug = d.displayName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20) || "cleaner";
    updates.username = `${slug}_${randomBytes(3).toString("hex")}`;
  }
  // A referral counts once, at first sign-up only.
  if (d.referralCode && !user.onboardedAt && !user.referredByPartnerId) {
    const [partner] = await db.select().from(partnersTable).where(and(
      eq(partnersTable.referralCode, d.referralCode.toUpperCase()),
      eq(partnersTable.status, "approved"),
    ));
    if (partner && partner.ownerUserId !== user.id) updates.referredByPartnerId = partner.id;
  }
  if (d.joinPartnerId && !(user.membershipPartnerId === d.joinPartnerId && user.membershipStatus === "approved")) {
    const [partner] = await db.select().from(partnersTable).where(and(
      eq(partnersTable.id, d.joinPartnerId),
      eq(partnersTable.status, "approved"),
    ));
    if (partner) {
      updates.membershipPartnerId = partner.id;
      updates.membershipStatus = partner.ownerUserId === user.id ? "approved" : "pending";
    }
  }
  await db.update(usersTable).set(updates).where(eq(usersTable.id, user.id));
  res.json(await ownProfile(user.id));
});

router.get("/users/me/achievements", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const result = await db.execute(sql`
    SELECT a.id, a.key, a.name, a.description, a.icon_emoji as "iconEmoji", ua.earned_at as "earnedAt"
    FROM user_achievements ua
    JOIN achievements a ON ua.achievement_id = a.id
    WHERE ua.user_id = ${req.user.id}
    ORDER BY ua.earned_at DESC
  `);
  res.json(GetMyAchievementsResponse.parse(result.rows));
});

router.get("/users/:userId", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const p = await loadProfile(rawId);
  if (!p) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const { id, username, displayName, profileImageUrl, xp, level, totalCleanups, totalReports, streakDays, teamId, teamName, createdAt } = p;
  res.json({ id, username, displayName, profileImageUrl, xp, level, totalCleanups, totalReports, streakDays, teamId, teamName, createdAt });
});

export default router;
