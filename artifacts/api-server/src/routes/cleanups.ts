import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, trashSpotsTable, cleanupReportsTable, cleanupVotesTable, usersTable } from "@workspace/db";
import {
  SubmitCleanupBody,
  VerifyCleanupParams,
  VerifyCleanupBody,
  VerifyCleanupResponse,
} from "@workspace/api-zod";
import { awardXP, checkAchievements } from "../lib/gamification";

const router: IRouter = Router();

const VERIFICATION_THRESHOLD = 3;

router.post("/cleanups", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = SubmitCleanupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { spotId, imageObjectPath } = parsed.data;
  const [spot] = await db.select().from(trashSpotsTable).where(eq(trashSpotsTable.id, spotId));
  if (!spot) {
    res.status(400).json({ error: "Trash spot not found" });
    return;
  }
  const imageAfterUrl = `/api/storage${imageObjectPath}`;
  const isFirstCleaner = spot.status === "active";
  let xpAwarded = spot.xpReward;
  if (isFirstCleaner) xpAwarded = Math.floor(xpAwarded * 2);

  const [cleanup] = await db.insert(cleanupReportsTable).values({
    spotId,
    userId: req.user.id,
    imageAfterUrl,
    verificationCount: 0,
    verified: "false",
    xpAwarded: 0,
  }).returning();

  await db.update(trashSpotsTable)
    .set({ status: "in_progress" })
    .where(eq(trashSpotsTable.id, spotId));

  res.status(201).json({
    id: cleanup.id,
    spotId: cleanup.spotId,
    imageAfterUrl: cleanup.imageAfterUrl,
    verificationCount: cleanup.verificationCount,
    verified: cleanup.verified === "true",
    userId: cleanup.userId,
    xpAwarded: cleanup.xpAwarded,
    createdAt: cleanup.createdAt,
  });
});

router.post("/cleanups/:cleanupId/verify", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const paramsResult = VerifyCleanupParams.safeParse(req.params);
  if (!paramsResult.success) {
    res.status(400).json({ error: paramsResult.error.message });
    return;
  }
  const parsed = VerifyCleanupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { cleanupId } = paramsResult.data;
  const { vote } = parsed.data;

  const [cleanup] = await db.select().from(cleanupReportsTable).where(eq(cleanupReportsTable.id, cleanupId));
  if (!cleanup) {
    res.status(404).json({ error: "Cleanup not found" });
    return;
  }

  await db.insert(cleanupVotesTable).values({ cleanupId, userId: req.user.id, vote });

  if (vote === "confirm") {
    const newCount = cleanup.verificationCount + 1;
    const isNowVerified = newCount >= VERIFICATION_THRESHOLD;

    const [updated] = await db.update(cleanupReportsTable)
      .set({
        verificationCount: newCount,
        verified: isNowVerified ? "true" : "false",
        xpAwarded: isNowVerified ? 150 : 0,
      })
      .where(eq(cleanupReportsTable.id, cleanupId))
      .returning();

    if (isNowVerified) {
      const [spot] = await db.select().from(trashSpotsTable).where(eq(trashSpotsTable.id, cleanup.spotId));
      if (spot) {
        const xpToAward = spot.xpReward;
        await awardXP(cleanup.userId, xpToAward, "cleanup verified");
        await db.update(usersTable)
          .set({ totalCleanups: sql`${usersTable.totalCleanups} + 1` })
          .where(eq(usersTable.id, cleanup.userId));
        await db.update(trashSpotsTable)
          .set({ status: "cleaned" })
          .where(eq(trashSpotsTable.id, cleanup.spotId));
        await checkAchievements(cleanup.userId);
      }
    }
    res.json(VerifyCleanupResponse.parse({
      id: updated.id,
      spotId: updated.spotId,
      imageAfterUrl: updated.imageAfterUrl,
      verificationCount: updated.verificationCount,
      verified: updated.verified === "true",
      userId: updated.userId,
      xpAwarded: updated.xpAwarded,
      createdAt: updated.createdAt,
    }));
  } else {
    res.json(VerifyCleanupResponse.parse({
      id: cleanup.id,
      spotId: cleanup.spotId,
      imageAfterUrl: cleanup.imageAfterUrl,
      verificationCount: cleanup.verificationCount,
      verified: cleanup.verified === "true",
      userId: cleanup.userId,
      xpAwarded: cleanup.xpAwarded,
      createdAt: cleanup.createdAt,
    }));
  }
});

export default router;
