import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { GetLeaderboardQueryParams, GetLeaderboardResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/leaderboard", async (req, res): Promise<void> => {
  const params = GetLeaderboardQueryParams.safeParse(req.query);
  const limit = params.success && params.data.limit ? params.data.limit : 50;
  const type = params.success ? params.data.type : "global";

  let result;
  if (type === "team" && params.success && params.data.teamId) {
    const teamId = params.data.teamId;
    result = await db.execute(sql`
      SELECT 
        ROW_NUMBER() OVER (ORDER BY u.xp DESC) as rank,
        u.id as "userId",
        u.username,
        u.display_name as "displayName",
        u.profile_image_url as "profileImageUrl",
        u.xp,
        u.level,
        u.total_cleanups as "totalCleanups",
        t.name as "teamName"
      FROM users u
      LEFT JOIN teams t ON u.team_id = t.id
      WHERE u.team_id = ${teamId}
      ORDER BY u.xp DESC
      LIMIT ${limit}
    `);
  } else {
    result = await db.execute(sql`
      SELECT 
        ROW_NUMBER() OVER (ORDER BY u.xp DESC) as rank,
        u.id as "userId",
        u.username,
        u.display_name as "displayName",
        u.profile_image_url as "profileImageUrl",
        u.xp,
        u.level,
        u.total_cleanups as "totalCleanups",
        t.name as "teamName"
      FROM users u
      LEFT JOIN teams t ON u.team_id = t.id
      ORDER BY u.xp DESC
      LIMIT ${limit}
    `);
  }

  res.json(GetLeaderboardResponse.parse(result.rows.map((r: any) => ({
    ...r,
    rank: Number(r.rank),
    xp: Number(r.xp),
    level: Number(r.level),
    totalCleanups: Number(r.totalCleanups),
  }))));
});

export default router;
