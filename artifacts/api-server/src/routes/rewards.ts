import { Router, type IRouter } from "express";
import { randomInt } from "crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, partnersTable, rewardsTable, redemptionsTable, usersTable } from "@workspace/db";
import {
  ListRewardsQueryParams,
  CreateRewardParams,
  CreateRewardBody,
  UpdateRewardParams,
  UpdateRewardBody,
  RedeemRewardParams,
  ConfirmRedemptionParams,
  ConfirmRedemptionBody,
} from "@workspace/api-zod";
import { ownedPartner } from "./partners";
import { makeCode } from "../lib/codes";

const router: IRouter = Router();

const redemptionSelect = {
  id: redemptionsTable.id,
  code: redemptionsTable.code,
  status: redemptionsTable.status,
  pointsCost: redemptionsTable.pointsCost,
  rewardTitle: rewardsTable.title,
  partnerName: partnersTable.name,
  createdAt: redemptionsTable.createdAt,
  usedAt: redemptionsTable.usedAt,
};

const redemptions = () =>
  db.select(redemptionSelect).from(redemptionsTable)
    .innerJoin(rewardsTable, eq(redemptionsTable.rewardId, rewardsTable.id))
    .innerJoin(partnersTable, eq(redemptionsTable.partnerId, partnersTable.id));

router.get("/rewards", async (req, res): Promise<void> => {
  const q = ListRewardsQueryParams.safeParse(req.query);
  const country = q.success ? q.data.countryCode : undefined;
  const rows = await db.select({ r: rewardsTable, p: partnersTable }).from(rewardsTable)
    .innerJoin(partnersTable, eq(rewardsTable.partnerId, partnersTable.id))
    .where(and(
      eq(rewardsTable.active, true),
      eq(partnersTable.status, "approved"),
      country ? eq(partnersTable.countryCode, country.toUpperCase()) : undefined,
    ))
    .orderBy(rewardsTable.pointsCost);
  res.json(rows.map(({ r, p }) => ({ ...r, partnerName: p.name, countryCode: p.countryCode, city: p.city })));
});

router.post("/partners/:partnerId/rewards", async (req, res): Promise<void> => {
  const params = CreateRewardParams.safeParse(req.params);
  const body = CreateRewardBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "A title and a cost of at least 10 points are required" });
    return;
  }
  const partner = await ownedPartner(req, res, params.data.partnerId);
  if (!partner) return;
  const [r] = await db.insert(rewardsTable).values({
    ...body.data,
    pointsCost: Math.round(body.data.pointsCost),
    partnerId: partner.id,
  }).returning();
  res.status(201).json({ ...r, partnerName: partner.name, countryCode: partner.countryCode, city: partner.city });
});

router.patch("/rewards/:rewardId", async (req, res): Promise<void> => {
  const params = UpdateRewardParams.safeParse(req.params);
  const body = UpdateRewardBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const [existing] = await db.select().from(rewardsTable).where(eq(rewardsTable.id, params.data.rewardId));
  if (!existing) {
    res.status(404).json({ error: "Reward not found" });
    return;
  }
  const partner = await ownedPartner(req, res, existing.partnerId);
  if (!partner) return;
  const [r] = await db.update(rewardsTable).set({ active: body.data.active })
    .where(eq(rewardsTable.id, existing.id)).returning();
  res.json({ ...r, partnerName: partner.name, countryCode: partner.countryCode, city: partner.city });
});

router.post("/rewards/:rewardId/redeem", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = RedeemRewardParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid reward" });
    return;
  }
  const [row] = await db.select({ r: rewardsTable, p: partnersTable }).from(rewardsTable)
    .innerJoin(partnersTable, eq(rewardsTable.partnerId, partnersTable.id))
    .where(and(eq(rewardsTable.id, params.data.rewardId), eq(rewardsTable.active, true), eq(partnersTable.status, "approved")));
  if (!row) {
    res.status(404).json({ error: "This reward is no longer available" });
    return;
  }
  const userId = req.user.id;
  const id = await db.transaction(async (tx) => {
    // Single conditional update so points can never be spent twice.
    const [paid] = await tx.update(usersTable)
      .set({ pointsSpent: sql`${usersTable.pointsSpent} + ${row.r.pointsCost}` })
      .where(and(eq(usersTable.id, userId), sql`${usersTable.xp} - ${usersTable.pointsSpent} >= ${row.r.pointsCost}`))
      .returning({ id: usersTable.id });
    if (!paid) return null;
    const [created] = await tx.insert(redemptionsTable).values({
      rewardId: row.r.id,
      partnerId: row.p.id,
      userId,
      code: makeCode(6, randomInt),
      pointsCost: row.r.pointsCost,
    }).returning({ id: redemptionsTable.id });
    return created.id;
  });
  if (!id) {
    res.status(400).json({ error: "You don't have enough points yet" });
    return;
  }
  const [out] = await redemptions().where(eq(redemptionsTable.id, id));
  res.status(201).json(out);
});

router.get("/redemptions/mine", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.json(await redemptions().where(eq(redemptionsTable.userId, req.user.id)).orderBy(desc(redemptionsTable.createdAt)));
});

router.post("/partners/:partnerId/redeem", async (req, res): Promise<void> => {
  const params = ConfirmRedemptionParams.safeParse(req.params);
  const body = ConfirmRedemptionBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Enter the customer's code" });
    return;
  }
  const partner = await ownedPartner(req, res, params.data.partnerId);
  if (!partner) return;
  const [used] = await db.update(redemptionsTable)
    .set({ status: "used", usedAt: new Date() })
    .where(and(
      eq(redemptionsTable.partnerId, partner.id),
      eq(redemptionsTable.code, body.data.code.trim().toUpperCase()),
      eq(redemptionsTable.status, "issued"),
    ))
    .returning({ id: redemptionsTable.id });
  if (!used) {
    res.status(400).json({ error: "Code not found or already used" });
    return;
  }
  const [out] = await redemptions().where(eq(redemptionsTable.id, used.id));
  res.json(out);
});

export default router;
