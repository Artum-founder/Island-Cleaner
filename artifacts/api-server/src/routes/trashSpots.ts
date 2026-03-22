import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { db, trashSpotsTable, trashSpotVotesTable, usersTable } from "@workspace/db";
import {
  ListTrashSpotsQueryParams,
  ListTrashSpotsResponse,
  ReportTrashSpotBody,
  GetTrashSpotParams,
  GetTrashSpotResponse,
  VoteOnSpotBody,
  VoteOnSpotParams,
} from "@workspace/api-zod";
import { awardXP, checkAchievements } from "../lib/gamification";

const router: IRouter = Router();

function xpForSeverity(severity: string): number {
  if (severity === "high") return 300;
  if (severity === "medium") return 150;
  return 50;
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

  res.json(ListTrashSpotsResponse.parse(spots.map(s => ({
    id: s.id,
    latitude: s.latitude,
    longitude: s.longitude,
    severity: s.severity,
    status: s.status,
    imageBeforeUrl: s.imageBeforeUrl,
    title: s.title,
    description: s.description,
    confirmCount: s.confirmCount,
    reportedBy: s.reportedBy,
    xpReward: s.xpReward,
    createdAt: s.createdAt,
  }))));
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
  }).returning();

  await db.update(usersTable)
    .set({ totalReports: sql`${usersTable.totalReports} + 1` })
    .where(eq(usersTable.id, req.user.id));

  await awardXP(req.user.id, 25, "reporting trash");
  await checkAchievements(req.user.id);

  res.status(201).json({
    id: spot.id,
    latitude: spot.latitude,
    longitude: spot.longitude,
    severity: spot.severity,
    status: spot.status,
    imageBeforeUrl: spot.imageBeforeUrl,
    title: spot.title,
    description: spot.description,
    confirmCount: spot.confirmCount,
    reportedBy: spot.reportedBy,
    xpReward: spot.xpReward,
    createdAt: spot.createdAt,
  });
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
           verification_count as "verificationCount", verified, user_id as "userId", 
           xp_awarded as "xpAwarded", created_at as "createdAt"
    FROM cleanup_reports WHERE spot_id = ${spotId} ORDER BY created_at DESC
  `);
  res.json(GetTrashSpotResponse.parse({
    id: spot.id,
    latitude: spot.latitude,
    longitude: spot.longitude,
    severity: spot.severity,
    status: spot.status,
    imageBeforeUrl: spot.imageBeforeUrl,
    title: spot.title,
    description: spot.description,
    confirmCount: spot.confirmCount,
    reportedBy: spot.reportedBy,
    xpReward: spot.xpReward,
    createdAt: spot.createdAt,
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

  await db.insert(trashSpotVotesTable).values({ spotId, userId: req.user.id, vote });
  if (vote === "confirm") {
    await db.update(trashSpotsTable)
      .set({ confirmCount: sql`${trashSpotsTable.confirmCount} + 1` })
      .where(eq(trashSpotsTable.id, spotId));
  }
  const [spot] = await db.select().from(trashSpotsTable).where(eq(trashSpotsTable.id, spotId));
  res.json({
    id: spot.id,
    latitude: spot.latitude,
    longitude: spot.longitude,
    severity: spot.severity,
    status: spot.status,
    imageBeforeUrl: spot.imageBeforeUrl,
    title: spot.title,
    description: spot.description,
    confirmCount: spot.confirmCount,
    reportedBy: spot.reportedBy,
    xpReward: spot.xpReward,
    createdAt: spot.createdAt,
  });
});

export default router;
