import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, teamsTable, usersTable } from "@workspace/db";
import {
  ListTeamsResponse,
  CreateTeamBody,
  JoinTeamParams,
  JoinTeamResponse,
  LeaveTeamParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/teams", async (req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT t.id, t.name, t.description, t.created_at as "createdAt",
           COUNT(u.id)::int as "memberCount",
           COALESCE(SUM(u.xp), 0)::int as "totalXp"
    FROM teams t
    LEFT JOIN users u ON u.team_id = t.id
    GROUP BY t.id
    ORDER BY "totalXp" DESC
  `);
  res.json(ListTeamsResponse.parse(result.rows));
});

router.post("/teams", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = CreateTeamBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [team] = await db.insert(teamsTable).values({
    name: parsed.data.name,
    description: parsed.data.description,
    createdBy: req.user.id,
  }).onConflictDoNothing().returning();
  if (!team) {
    res.status(409).json({ error: "A team with this name already exists" });
    return;
  }

  await db.update(usersTable).set({ teamId: team.id }).where(eq(usersTable.id, req.user.id));

  res.status(201).json({
    id: team.id,
    name: team.name,
    description: team.description,
    memberCount: 1,
    totalXp: 0,
    createdAt: team.createdAt,
  });
});

router.post("/teams/:teamId/join", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const paramsResult = JoinTeamParams.safeParse(req.params);
  if (!paramsResult.success) {
    res.status(400).json({ error: paramsResult.error.message });
    return;
  }
  const { teamId } = paramsResult.data;
  const [team] = await db.select().from(teamsTable).where(eq(teamsTable.id, teamId));
  if (!team) {
    res.status(404).json({ error: "Team not found" });
    return;
  }
  await db.update(usersTable).set({ teamId }).where(eq(usersTable.id, req.user.id));

  const result = await db.execute(sql`
    SELECT t.id, t.name, t.description, t.created_at as "createdAt",
           COUNT(u.id)::int as "memberCount",
           COALESCE(SUM(u.xp), 0)::int as "totalXp"
    FROM teams t
    LEFT JOIN users u ON u.team_id = t.id
    WHERE t.id = ${teamId}
    GROUP BY t.id
  `);
  res.json(JoinTeamResponse.parse(result.rows[0]));
});

router.post("/teams/:teamId/leave", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const paramsResult = LeaveTeamParams.safeParse(req.params);
  if (!paramsResult.success) {
    res.status(400).json({ error: paramsResult.error.message });
    return;
  }
  await db.update(usersTable).set({ teamId: null }).where(eq(usersTable.id, req.user.id));
  res.json({ success: true });
});

export default router;
