import { Router, type IRouter } from "express";
import { and, eq, sql } from "drizzle-orm";
import { db, trashSpotsTable, cleanupReportsTable, cleanupVotesTable, usersTable } from "@workspace/db";
import {
  SubmitCleanupBody,
  VerifyCleanupParams,
  VerifyCleanupBody,
  VerifyCleanupResponse,
} from "@workspace/api-zod";
import { awardXP, checkAchievements, updateStreak } from "../lib/gamification";
import { uploadedImageExists } from "../lib/images";

const router: IRouter = Router();

const VERIFICATION_THRESHOLD = 3;

function cleanupToJson(c: any) {
  return {
    id: c.id,
    spotId: c.spotId ?? c.spot_id,
    imageAfterUrl: c.imageAfterUrl ?? c.image_after_url,
    verificationCount: c.verificationCount ?? c.verification_count,
    verified: c.verified === "true" || c.verified === true,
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
  if (!(await uploadedImageExists(imageObjectPath))) {
    res.status(400).json({ error: "Please upload an after photo" });
    return;
  }
  const imageAfterUrl = `/api/storage${imageObjectPath}`;
  const [reused] = await db.select({ id: cleanupReportsTable.id }).from(cleanupReportsTable).where(eq(cleanupReportsTable.imageAfterUrl, imageAfterUrl));
  if (reused) {
    res.status(400).json({ error: "This photo was already used" });
    return;
  }

  // Claim the spot and file the report in one statement; only one cleanup can await
  // verification at a time.
  const claim = await db.execute(sql`
    WITH claimed AS (
      UPDATE trash_spots SET status = 'in_progress', updated_at = now()
      WHERE id = ${spotId} AND status = 'active'
      RETURNING id
    )
    INSERT INTO cleanup_reports (spot_id, user_id, image_after_url, verification_count, verified, is_first_cleaner, xp_awarded)
    SELECT id, ${req.user.id}::text, ${imageAfterUrl}::text, 0, 'false', true, 0 FROM claimed
    RETURNING id
  `);
  const claimedId = claim.rows[0]?.id as number | undefined;
  const [cleanup] = claimedId
    ? await db.select().from(cleanupReportsTable).where(eq(cleanupReportsTable.id, claimedId))
    : [];
  if (!cleanup) {
    res.status(400).json({ error: "This spot is already cleaned or awaiting verification" });
    return;
  }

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

  if (cleanup.verified !== "false") {
    res.status(400).json({ error: "This cleanup has already been decided" });
    return;
  }

  // Prevent duplicate votes (unique index will also enforce this)
  try {
    await db.insert(cleanupVotesTable).values({ cleanupId, userId: req.user.id, vote });
  } catch {
    res.status(409).json({ error: "You have already voted on this cleanup" });
    return;
  }

  const stillPending = and(eq(cleanupReportsTable.id, cleanupId), eq(cleanupReportsTable.verified, "false"));

  if (vote === "confirm") {
    const [counted] = await db.update(cleanupReportsTable)
      .set({ verificationCount: sql`${cleanupReportsTable.verificationCount} + 1` })
      .where(stillPending)
      .returning();

    if (counted && counted.verificationCount >= VERIFICATION_THRESHOLD) {
      const [spot] = await db.select().from(trashSpotsTable).where(eq(trashSpotsTable.id, cleanup.spotId));
      const baseXp = spot?.xpReward ?? 150;
      const xpToAward = cleanup.isFirstCleaner ? baseXp * 2 : baseXp;
      // Only the request that flips the status pays out.
      const [won] = await db.update(cleanupReportsTable)
        .set({ verified: "true", xpAwarded: xpToAward })
        .where(stillPending)
        .returning();
      if (won) {
        await awardXP(cleanup.userId, xpToAward, "cleanup verified");
        await db.update(usersTable)
          .set({ totalCleanups: sql`${usersTable.totalCleanups} + 1` })
          .where(eq(usersTable.id, cleanup.userId));
        await db.update(trashSpotsTable).set({ status: "cleaned" }).where(eq(trashSpotsTable.id, cleanup.spotId));
        await checkAchievements(cleanup.userId);
      }
    }

    await awardXP(req.user.id, 10, "verified a cleanup");
    await updateStreak(req.user.id);
  } else {
    const [disputes] = await db.select({ n: sql<number>`count(*)::int` }).from(cleanupVotesTable)
      .where(and(eq(cleanupVotesTable.cleanupId, cleanupId), eq(cleanupVotesTable.vote, "dispute")));
    if (disputes.n >= VERIFICATION_THRESHOLD) {
      const [rejected] = await db.update(cleanupReportsTable).set({ verified: "rejected" }).where(stillPending).returning();
      if (rejected) {
        await db.update(trashSpotsTable).set({ status: "active" }).where(eq(trashSpotsTable.id, cleanup.spotId));
      }
    }
  }

  const [updated] = await db.select().from(cleanupReportsTable).where(eq(cleanupReportsTable.id, cleanupId));
  res.json(VerifyCleanupResponse.parse(cleanupToJson(updated)));
});

export default router;
