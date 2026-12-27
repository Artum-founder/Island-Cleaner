import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { desc, eq, inArray, sql } from "drizzle-orm";
import {
  db, usersTable, partnersTable, trashSpotsTable, cleanupReportsTable,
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

  // One statement, so a report is removed completely or not at all. A user who both
  // reported and cleaned the spot gets a single combined counter update.
  const result = await db.execute(sql`
    WITH spot AS (
      DELETE FROM trash_spots WHERE id = ${spotId} RETURNING reported_by, report_xp
    ), cleanups AS (
      DELETE FROM cleanup_reports WHERE spot_id = ${spotId} AND EXISTS (SELECT 1 FROM spot)
      RETURNING id, user_id, verified, xp_awarded
    ), deleted_cleanup_votes AS (
      DELETE FROM cleanup_votes WHERE cleanup_id IN (SELECT id FROM cleanups)
    ), deleted_spot_votes AS (
      DELETE FROM trash_spot_votes WHERE spot_id = ${spotId}
    ), counters AS (
      UPDATE users u SET
        total_reports = GREATEST(u.total_reports - d.reports, 0),
        total_cleanups = GREATEST(u.total_cleanups - d.cleaned, 0),
        updated_at = now()
      FROM (
        SELECT id, SUM(reports)::int AS reports, SUM(cleaned)::int AS cleaned FROM (
          SELECT reported_by AS id, 1 AS reports, 0 AS cleaned FROM spot
          UNION ALL
          SELECT user_id, 0, 1 FROM cleanups WHERE verified = 'true'
        ) changes GROUP BY id
      ) d
      WHERE u.id = d.id
    )
    SELECT reported_by AS "reportedBy", report_xp AS "reportXp",
      COALESCE((SELECT json_agg(json_build_object('userId', user_id, 'xpAwarded', xp_awarded)) FROM cleanups), '[]'::json) AS cleanups
    FROM spot
  `);
  const removed = result.rows[0] as
    | { reportedBy: string; reportXp: number; cleanups: { userId: string; xpAwarded: number }[] }
    | undefined;
  if (!removed) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  // Take back the points this report and its cleanup paid out.
  if (removed.reportXp) await awardXP(removed.reportedBy, -removed.reportXp, "report removed by admin");
  for (const c of removed.cleanups) {
    if (c.xpAwarded) await awardXP(c.userId, -c.xpAwarded, "cleanup removed by admin");
  }
  res.json({ success: true });
});

export default router;
