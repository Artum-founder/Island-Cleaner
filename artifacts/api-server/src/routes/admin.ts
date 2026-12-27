import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { desc, eq, inArray, sql } from "drizzle-orm";
import {
  db, usersTable, partnersTable, trashSpotsTable, trashSpotVotesTable, cleanupReportsTable, cleanupVotesTable,
} from "@workspace/db";
import { AdminDeleteReportParams } from "@workspace/api-zod";
import { isAdmin } from "../lib/admin";
import { awardXP } from "../lib/gamification";

const router: IRouter = Router();

async function superadminOnly(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated() || !(await isAdmin(req.user.id))) {
    res.status(403).json({ error: "Admins only" });
    return;
  }
  next();
}

router.get("/admin/users", superadminOnly, async (_req, res): Promise<void> => {
  const rows = await db.select({ u: usersTable, referredBy: partnersTable.name })
    .from(usersTable)
    .leftJoin(partnersTable, eq(usersTable.referredByPartnerId, partnersTable.id))
    .orderBy(desc(usersTable.createdAt))
    .limit(500);
  res.json(rows.map(({ u, referredBy }) => ({
    id: u.id,
    displayName: u.displayName || u.username || "New cleaner",
    email: u.email,
    city: u.city,
    countryCode: u.countryCode,
    xp: u.xp,
    points: Math.max(u.xp - u.pointsSpent, 0),
    totalReports: u.totalReports,
    totalCleanups: u.totalCleanups,
    referredBy,
    createdAt: u.createdAt,
  })));
});

router.get("/admin/reports", superadminOnly, async (_req, res): Promise<void> => {
  const spots = await db.select({ s: trashSpotsTable, name: usersTable.displayName })
    .from(trashSpotsTable)
    .leftJoin(usersTable, eq(trashSpotsTable.reportedBy, usersTable.id))
    .orderBy(desc(trashSpotsTable.createdAt))
    .limit(200);
  const ids = spots.map(({ s }) => s.id);
  const cleanups = ids.length
    ? await db.select().from(cleanupReportsTable).where(inArray(cleanupReportsTable.spotId, ids)).orderBy(cleanupReportsTable.createdAt)
    : [];
  const after = new Map(cleanups.map((c) => [c.spotId, c.imageAfterUrl]));
  res.json(spots.map(({ s, name }) => ({
    id: s.id,
    title: s.title,
    severity: s.severity,
    status: s.status,
    latitude: s.latitude,
    longitude: s.longitude,
    imageBeforeUrl: s.imageBeforeUrl,
    imageAfterUrl: after.get(s.id) ?? null,
    reporterName: name || "Unknown",
    createdAt: s.createdAt,
  })));
});

router.delete("/admin/reports/:spotId", superadminOnly, async (req, res): Promise<void> => {
  const params = AdminDeleteReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid report" });
    return;
  }
  const { spotId } = params.data;

  const removed = await db.transaction(async (tx) => {
    const [spot] = await tx.delete(trashSpotsTable).where(eq(trashSpotsTable.id, spotId)).returning();
    if (!spot) return null;
    const cleanups = await tx.delete(cleanupReportsTable).where(eq(cleanupReportsTable.spotId, spotId)).returning();
    if (cleanups.length) {
      await tx.delete(cleanupVotesTable).where(inArray(cleanupVotesTable.cleanupId, cleanups.map((c) => c.id)));
    }
    await tx.delete(trashSpotVotesTable).where(eq(trashSpotVotesTable.spotId, spotId));
    await tx.update(usersTable)
      .set({ totalReports: sql`GREATEST(${usersTable.totalReports} - 1, 0)` })
      .where(eq(usersTable.id, spot.reportedBy));
    for (const c of cleanups.filter((c) => c.verified === "true")) {
      await tx.update(usersTable)
        .set({ totalCleanups: sql`GREATEST(${usersTable.totalCleanups} - 1, 0)` })
        .where(eq(usersTable.id, c.userId));
    }
    return { spot, cleanups };
  });
  if (!removed) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  // Take back the points this report and its cleanup paid out.
  if (removed.spot.reportXp) await awardXP(removed.spot.reportedBy, -removed.spot.reportXp, "report removed by admin");
  for (const c of removed.cleanups) {
    if (c.xpAwarded) await awardXP(c.userId, -c.xpAwarded, "cleanup removed by admin");
  }
  res.json({ success: true });
});

export default router;
