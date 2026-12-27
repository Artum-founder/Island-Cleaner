import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { db, trashSpotsTable, trashSpotVotesTable, cleanupReportsTable, cleanupVotesTable, usersTable } from "@workspace/db";
import {
  ListTrashSpotsQueryParams,
  ListTrashSpotsResponse,
  ReportTrashSpotBody,
  GetTrashSpotParams,
  GetTrashSpotResponse,
  VoteOnSpotBody,
  VoteOnSpotParams,
  DeleteTrashSpotParams,
} from "@workspace/api-zod";
import { awardXP, checkAchievements, updateStreak } from "../lib/gamification";
import { deleteUploadedImages, uploadedImageExists } from "../lib/images";
import { isAdmin } from "../lib/admin";

const REPORT_XP = 25;
const REWARDED_REPORTS_PER_DAY = 5;

const router: IRouter = Router();

function xpForSeverity(severity: string): number {
  if (severity === "high") return 300;
  if (severity === "medium") return 150;
  return 50;
}

function spotToJson(s: any) {
  return {
    id: s.id,
    latitude: s.latitude,
    longitude: s.longitude,
    severity: s.severity,
    status: s.status,
    imageBeforeUrl: s.imageBeforeUrl ?? s.image_before_url,
    title: s.title,
    description: s.description,
    confirmCount: s.confirmCount ?? s.confirm_count,
    reportedBy: s.reportedBy ?? s.reported_by,
    xpReward: s.xpReward ?? s.xp_reward,
    createdAt: s.createdAt ?? s.created_at,
  };
}

router.get("/trash-spots", async (req, res): Promise<void> => {
  const params = ListTrashSpotsQueryParams.safeParse(req.query);
  const conditions: any[] = [];
  if (params.success) {
    if (params.data.minLat !== undefined) conditions.push(gte(trashSpotsTable.latitude, params.data.minLat));
    if (params.data.maxLat !== undefined) conditions.push(lte(trashSpotsTable.latitude, params.data.maxLat));
    if (params.data.minLng !== undefined) conditions.push(gte(trashSpotsTable.longitude, params.data.minLng));
    if (params.data.maxLng !== undefined) conditions.push(lte(trashSpotsTable.longitude, params.data.maxLng));
    if (params.data.status !== undefined) conditions.push(eq(trashSpotsTable.status, params.data.status));
  }
  const spots = conditions.length > 0
    ? await db.select().from(trashSpotsTable).where(and(...conditions)).orderBy(trashSpotsTable.createdAt)
    : await db.select().from(trashSpotsTable).orderBy(trashSpotsTable.createdAt);

  res.json(ListTrashSpotsResponse.parse(spots.map(spotToJson)));
});

router.post("/trash-spots", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = ReportTrashSpotBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { latitude, longitude, severity, imageObjectPath, title, description } = parsed.data;
  const imageUrl = `/api/storage${imageObjectPath}`;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || !(await uploadedImageExists(imageObjectPath))) {
    res.status(400).json({ error: "A valid location and photo are required" });
    return;
  }
  const [reused] = await db.select({ id: trashSpotsTable.id }).from(trashSpotsTable).where(eq(trashSpotsTable.imageBeforeUrl, imageUrl));
  if (reused) {
    res.status(400).json({ error: "This photo was already used for a report" });
    return;
  }
  const [recent] = await db.select({ n: sql<number>`count(*)::int` }).from(trashSpotsTable).where(and(
    eq(trashSpotsTable.reportedBy, req.user.id),
    gte(trashSpotsTable.createdAt, new Date(Date.now() - 86_400_000)),
  ));
  const reportXp = recent.n < REWARDED_REPORTS_PER_DAY ? REPORT_XP : 0;
  const xpReward = xpForSeverity(severity);

  const [spot] = await db.insert(trashSpotsTable).values({
    latitude,
    longitude,
    severity,
    status: "active",
    imageBeforeUrl: imageUrl,
    title,
    description,
    xpReward,
    reportedBy: req.user.id,
    confirmCount: 0,
    reportXp,
  }).returning();

  await db.update(usersTable)
    .set({ totalReports: sql`${usersTable.totalReports} + 1` })
    .where(eq(usersTable.id, req.user.id));

  if (reportXp) await awardXP(req.user.id, reportXp, "reporting trash");
  await updateStreak(req.user.id);
  await checkAchievements(req.user.id);

  res.status(201).json(spotToJson(spot));
});

router.get("/trash-spots/:spotId", async (req, res): Promise<void> => {
  const paramsResult = GetTrashSpotParams.safeParse(req.params);
  if (!paramsResult.success) {
    res.status(400).json({ error: paramsResult.error.message });
    return;
  }
  const { spotId } = paramsResult.data;
  const [spot] = await db.select().from(trashSpotsTable).where(eq(trashSpotsTable.id, spotId));
  if (!spot) {
    res.status(404).json({ error: "Trash spot not found" });
    return;
  }
  const cleanups = await db.execute(sql`
    SELECT id, spot_id as "spotId", image_after_url as "imageAfterUrl", 
           verification_count as "verificationCount", verified, 
           is_first_cleaner as "isFirstCleaner",
           user_id as "userId", xp_awarded as "xpAwarded", created_at as "createdAt"
    FROM cleanup_reports WHERE spot_id = ${spotId} ORDER BY created_at DESC
  `);
  res.json(GetTrashSpotResponse.parse({
    ...spotToJson(spot),
    cleanups: cleanups.rows.map((c: any) => ({ ...c, verified: c.verified === "true" })),
  }));
});

router.post("/trash-spots/:spotId/vote", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const paramsResult = VoteOnSpotParams.safeParse(req.params);
  if (!paramsResult.success) {
    res.status(400).json({ error: paramsResult.error.message });
    return;
  }
  const parsed = VoteOnSpotBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { spotId } = paramsResult.data;
  const { vote } = parsed.data;

  const [target] = await db.select().from(trashSpotsTable).where(eq(trashSpotsTable.id, spotId));
  if (!target) {
    res.status(404).json({ error: "Trash spot not found" });
    return;
  }
  if (target.reportedBy === req.user.id) {
    res.status(400).json({ error: "You cannot vote on your own report" });
    return;
  }

  // Prevent duplicate votes
  try {
    await db.insert(trashSpotVotesTable).values({ spotId, userId: req.user.id, vote });
  } catch {
    res.status(409).json({ error: "You have already voted on this spot" });
    return;
  }

  if (vote === "confirm") {
    await db.update(trashSpotsTable)
      .set({ confirmCount: sql`${trashSpotsTable.confirmCount} + 1` })
      .where(eq(trashSpotsTable.id, spotId));
    await awardXP(req.user.id, 5, "confirming a trash spot");
  }
  const [spot] = await db.select().from(trashSpotsTable).where(eq(trashSpotsTable.id, spotId));
  res.json(spotToJson(spot));
});

router.delete("/trash-spots/:spotId", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const paramsResult = DeleteTrashSpotParams.safeParse(req.params);
  if (!paramsResult.success) {
    res.status(400).json({ error: paramsResult.error.message });
    return;
  }
  const { spotId } = paramsResult.data;

  const [spot] = await db.select().from(trashSpotsTable).where(eq(trashSpotsTable.id, spotId));
  if (!spot) {
    res.status(404).json({ error: "Trash spot not found" });
    return;
  }

  const admin = await isAdmin(req.user.id);
  if (!admin && String(spot.reportedBy) !== String(req.user.id)) {
    res.status(403).json({ error: "You can only delete your own reports" });
    return;
  }

  if (!admin && spot.status !== "active") {
    res.status(400).json({ error: "This spot has a cleanup on it and can no longer be deleted" });
    return;
  }

  // Cascade delete: votes on cleanups → cleanups → spot votes → spot
  const cleanups = await db.select({ id: cleanupReportsTable.id, imageAfterUrl: cleanupReportsTable.imageAfterUrl })
    .from(cleanupReportsTable)
    .where(eq(cleanupReportsTable.spotId, spotId));

  for (const cleanup of cleanups) {
    await db.delete(cleanupVotesTable).where(eq(cleanupVotesTable.cleanupId, cleanup.id));
  }
  await db.delete(cleanupReportsTable).where(eq(cleanupReportsTable.spotId, spotId));
  await db.delete(trashSpotVotesTable).where(eq(trashSpotVotesTable.spotId, spotId));
  await db.delete(trashSpotsTable).where(eq(trashSpotsTable.id, spotId));

  // Removed photos must not stay reachable by their address.
  await deleteUploadedImages([spot.imageBeforeUrl, ...cleanups.map((c) => c.imageAfterUrl)]);

  // Decrement reporter's count (floor at 0)
  await db.update(usersTable)
    .set({ totalReports: sql`GREATEST(${usersTable.totalReports} - 1, 0)` })
    .where(eq(usersTable.id, spot.reportedBy));

  if (spot.reportXp) await awardXP(spot.reportedBy, -spot.reportXp, "report deleted");

  res.json({ success: true });
});

export default router;
