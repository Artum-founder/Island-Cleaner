import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, usersTable, achievementsTable, userAchievementsTable } from "@workspace/db";
import {
  GetMyProfileResponse,
  UpdateMyProfileBody,
  GetUserProfileResponse,
  GetMyAchievementsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getUserWithTeam(userId: string) {
  const result = await db.execute(sql`
    SELECT u.*, t.name as team_name
    FROM users u
    LEFT JOIN teams t ON u.team_id = t.id
    WHERE u.id = ${userId}
    LIMIT 1
  `);
  return result.rows[0] as any;
}

router.get("/users/me", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const user = await getUserWithTeam(req.user.id);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(GetMyProfileResponse.parse({
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    profileImageUrl: user.profile_image_url,
    xp: user.xp,
    level: user.level,
    totalCleanups: user.total_cleanups,
    totalReports: user.total_reports,
    streakDays: user.streak_days,
    teamId: user.team_id,
    teamName: user.team_name,
    homeLat: user.home_lat ? Number(user.home_lat) : null,
    homeLng: user.home_lng ? Number(user.home_lng) : null,
    createdAt: new Date(user.created_at),
  }));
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
  const updates: any = {};
  if (parsed.data.username !== undefined) updates.username = parsed.data.username;
  if (parsed.data.displayName !== undefined) updates.displayName = parsed.data.displayName;
  if (parsed.data.homeLat !== undefined) updates.homeLat = parsed.data.homeLat;
  if (parsed.data.homeLng !== undefined) updates.homeLng = parsed.data.homeLng;
  if (parsed.data.profileImageUrl !== undefined) updates.profileImageUrl = parsed.data.profileImageUrl;

  await db.update(usersTable).set(updates).where(eq(usersTable.id, req.user.id));
  const user = await getUserWithTeam(req.user.id);
  res.json(GetMyProfileResponse.parse({
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    profileImageUrl: user.profile_image_url,
    xp: user.xp,
    level: user.level,
    totalCleanups: user.total_cleanups,
    totalReports: user.total_reports,
    streakDays: user.streak_days,
    teamId: user.team_id,
    teamName: user.team_name,
    homeLat: user.home_lat ? Number(user.home_lat) : null,
    homeLng: user.home_lng ? Number(user.home_lng) : null,
    createdAt: new Date(user.created_at),
  }));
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
  const user = await getUserWithTeam(rawId);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(GetUserProfileResponse.parse({
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    profileImageUrl: user.profile_image_url,
    xp: user.xp,
    level: user.level,
    totalCleanups: user.total_cleanups,
    totalReports: user.total_reports,
    streakDays: user.streak_days,
    teamId: user.team_id,
    teamName: user.team_name,
    createdAt: new Date(user.created_at),
  }));
});

export default router;
