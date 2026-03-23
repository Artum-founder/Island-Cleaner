import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, trashSpotsTable, cleanupReportsTable, cleanupVotesTable, usersTable } from "@workspace/db";
import {
  SubmitCleanupBody,
  VerifyCleanupParams,
  VerifyCleanupBody,
  VerifyCleanupResponse,
} from "@workspace/api-zod";
import { awardXP, checkAchievements, updateStreak } from "../lib/gamification";

const router: IRouter = Router();

const VERIFICATION_THRESHOLD = 3;

function cleanupToJson(c: any) {
  return {
    id: c.id,
    spotId: c.spotId ?? c.spot_id,
    imageAfterUrl: c.imageAfterUrl ?? c.image_after_url,
    verificationCount: c.verificationCount ?? c.verification_count,
    verified: (c.verified ?? c.verified) === "true" || c.verified === true,
    isFirstCleaner: c.isFirstCleaner ?? c.is_first_cleaner ?? false,
    userId: c.userId ?? c.user_id,
    xpAwarded: c.xpAwarded ?? c.xp_awarded,
    createdAt: c.createdAt ?? c.created_at,
  };
}

// GET /api/cleanups/pending — list cleanups awaiting community verification
router.get("/cleanups/pending", async (req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT 
      cr.id, cr.spot_id as "spotId", cr.image_after_url as "imageAfterUrl",
      cr.verification_count as "verificationCount", cr.verified,
      cr.is_first_cleaner as "isFirstCleaner",
      cr.user_id as "userId", cr.xp_awarded as "xpAwarded", cr.created_at as "createdAt",
      ts.title, ts.severity, ts.image_before_url as "imageBeforeUrl",
      ts.latitude, ts.longitude, ts.xp_reward as "xpReward",
      u.display_name as "cleanerDisplayName", u.username as "cleanerUsername",
      u.profile_image_url as "cleanerProfileImageUrl"
    FROM cleanup_reports cr
    JOIN trash_spots ts ON cr.spot_id = ts.id
    LEFT JOIN users u ON cr.user_id = u.id
    WHERE cr.verified = 'false'
    ORDER BY cr.created_at DESC
    LIMIT 50
  `);

  // check if current user already voted on each
  const userId = req.isAuthenticated() ? req.user.id : null;
  const rows = await Promise.all(result.rows.map(async (row: any) => {
    let hasVoted = false;
    if (userId) {
      const vote = await db.execute(sql`
        SELECT id FROM cleanup_votes WHERE cleanup_id = ${row.id} AND user_id = ${userId} LIMIT 1
      `);
      hasVoted = vote.rows.length > 0;
    }
    return { ...row, verified: row.verified === "true", hasVoted };
  }));

  res.json(rows);
});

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
  if (spot.status === "cleaned") {
    res.status(400).json({ error: "This spot has already been cleaned" });
    return;
  }

  const imageAfterUrl = `/api/storage${imageObjectPath}`;
  const isFirstCleaner = spot.status === "active";

  const [cleanup] = await db.insert(cleanupReportsTable).values({
    spotId,
    userId: req.user.id,
    imageAfterUrl,
    verificationCount: 0,
    verified: "false",
    isFirstCleaner,
    xpAwarded: 0,
  }).returning();

  await db.update(trashSpotsTable)
    .set({ status: "in_progress" })
    .where(eq(trashSpotsTable.id, spotId));

  await updateStreak(req.user.id);

  res.status(201).json(cleanupToJson(cleanup));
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

  if (cleanup.userId === req.user.id) {
    res.status(400).json({ error: "You cannot verify your own cleanup" });
    return;
  }

  // Prevent duplicate votes (unique index will also enforce this)
  try {
    await db.insert(cleanupVotesTable).values({ cleanupId, userId: req.user.id, vote });
  } catch {
    res.status(409).json({ error: "You have already voted on this cleanup" });
    return;
  }

  if (vote === "confirm") {
    const newCount = cleanup.verificationCount + 1;
    const isNowVerified = newCount >= VERIFICATION_THRESHOLD;

    const [spot] = await db.select().from(trashSpotsTable).where(eq(trashSpotsTable.id, cleanup.spotId));
    const baseXp = spot?.xpReward ?? 150;
    const xpToAward = cleanup.isFirstCleaner ? baseXp * 2 : baseXp;

    const [updated] = await db.update(cleanupReportsTable)
      .set({
        verificationCount: newCount,
        verified: isNowVerified ? "true" : "false",
        xpAwarded: isNowVerified ? xpToAward : 0,
      })
      .where(eq(cleanupReportsTable.id, cleanupId))
      .returning();

    if (isNowVerified && spot) {
      await awardXP(cleanup.userId, xpToAward, `cleanup verified (first=${cleanup.isFirstCleaner})`);
      await db.update(usersTable)
        .set({ totalCleanups: sql`${usersTable.totalCleanups} + 1` })
        .where(eq(usersTable.id, cleanup.userId));
      await db.update(trashSpotsTable)
        .set({ status: "cleaned" })
        .where(eq(trashSpotsTable.id, cleanup.spotId));
      await checkAchievements(cleanup.userId);
    }

    // Award small XP to verifier too
    await awardXP(req.user.id, 10, "verified a cleanup");
    await updateStreak(req.user.id);

    res.json(VerifyCleanupResponse.parse(cleanupToJson(updated)));
  } else {
    res.json(VerifyCleanupResponse.parse(cleanupToJson(cleanup)));
  }
});

export default router;
