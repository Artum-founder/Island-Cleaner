import { Router, type IRouter, type Request, type Response } from "express";
import { randomInt } from "crypto";
import { and, desc, eq, or, sql } from "drizzle-orm";
import { db, partnersTable, rewardsTable, redemptionsTable, usersTable } from "@workspace/db";
import {
  ListPartnersQueryParams,
  CreatePartnerBody,
  GetPartnerByCodeParams,
  RequestMembershipParams,
  ReviewMemberParams,
  ReviewMemberBody,
  ReviewPartnerParams,
  ReviewPartnerBody,
} from "@workspace/api-zod";
import { isAdmin } from "../lib/admin";
import { makeCode } from "../lib/codes";

const router: IRouter = Router();

type Partner = typeof partnersTable.$inferSelect;

/** Public shape: never exposes the owner or contact email. */
export function partnerToJson(p: Partner) {
  const { contactEmail: _e, ownerUserId: _o, reviewedAt: _r, ...rest } = p;
  return rest;
}

export async function ownedPartner(req: Request, res: Response, partnerId: number): Promise<Partner | null> {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  const [partner] = await db.select().from(partnersTable).where(eq(partnersTable.id, partnerId));
  if (!partner || partner.ownerUserId !== req.user.id || partner.status !== "approved") {
    res.status(403).json({ error: "Only the approved organisation admin can do this" });
    return null;
  }
  return partner;
}

router.get("/partners", async (req, res): Promise<void> => {
  const q = ListPartnersQueryParams.safeParse(req.query);
  const country = q.success ? q.data.countryCode : undefined;
  const rows = await db.select().from(partnersTable)
    .where(and(eq(partnersTable.status, "approved"), country ? eq(partnersTable.countryCode, country.toUpperCase()) : undefined))
    .orderBy(partnersTable.name);
  res.json(rows.map(partnerToJson));
});

router.post("/partners", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = CreatePartnerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please complete all required fields" });
    return;
  }
  const d = parsed.data;
  let website: URL;
  try {
    website = new URL(/^https?:\/\//i.test(d.website) ? d.website : `https://${d.website}`);
  } catch {
    res.status(400).json({ error: "Please enter a valid website or social page link" });
    return;
  }
  if (!website.hostname.includes(".") || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.contactEmail)) {
    res.status(400).json({ error: "Please enter a valid website link and contact email" });
    return;
  }
  const [pending] = await db.select({ n: sql<number>`count(*)::int` }).from(partnersTable)
    .where(and(eq(partnersTable.ownerUserId, req.user.id), eq(partnersTable.status, "pending")));
  if (pending.n >= 3) {
    res.status(400).json({ error: "You already have requests waiting for review" });
    return;
  }
  const [partner] = await db.insert(partnersTable).values({
    ...d,
    countryCode: d.countryCode.toUpperCase(),
    website: website.href,
    ownerUserId: req.user.id,
    referralCode: makeCode(8, randomInt),
    status: "pending",
  }).returning();
  res.status(201).json(partnerToJson(partner));
});

router.get("/partners/mine", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const partners = await db.select().from(partnersTable)
    .where(eq(partnersTable.ownerUserId, req.user.id))
    .orderBy(desc(partnersTable.createdAt));

  const out = await Promise.all(partners.map(async (p) => {
    const approvedMember = and(eq(usersTable.membershipPartnerId, p.id), eq(usersTable.membershipStatus, "approved"));
    const [[referred], [members], [community], [used], rewards, pendingMembers] = await Promise.all([
      db.select({ n: sql<number>`count(*)::int` }).from(usersTable).where(eq(usersTable.referredByPartnerId, p.id)),
      db.select({ n: sql<number>`count(*)::int` }).from(usersTable).where(approvedMember),
      db.select({ n: sql<number>`coalesce(sum(${usersTable.xp}), 0)::int` }).from(usersTable)
        .where(or(eq(usersTable.referredByPartnerId, p.id), approvedMember)),
      db.select({ n: sql<number>`count(*)::int` }).from(redemptionsTable)
        .where(and(eq(redemptionsTable.partnerId, p.id), eq(redemptionsTable.status, "used"))),
      db.select().from(rewardsTable).where(eq(rewardsTable.partnerId, p.id)).orderBy(rewardsTable.pointsCost),
      db.select({ userId: usersTable.id, displayName: usersTable.displayName, username: usersTable.username, profileImageUrl: usersTable.profileImageUrl })
        .from(usersTable)
        .where(and(eq(usersTable.membershipPartnerId, p.id), eq(usersTable.membershipStatus, "pending"))),
    ]);
    return {
      partner: partnerToJson(p),
      referredCount: referred.n,
      memberCount: members.n,
      communityPoints: community.n,
      redemptionsUsed: used.n,
      rewards: rewards.map((r) => ({ ...r, partnerName: p.name, countryCode: p.countryCode, city: p.city })),
      pendingMembers: pendingMembers.map((m) => ({
        userId: m.userId,
        displayName: m.displayName || m.username || "Cleaner",
        profileImageUrl: m.profileImageUrl,
      })),
    };
  }));
  res.json(out);
});

router.get("/partners/code/:code", async (req, res): Promise<void> => {
  const { code } = GetPartnerByCodeParams.parse(req.params);
  const [p] = await db.select().from(partnersTable)
    .where(and(eq(partnersTable.referralCode, code.toUpperCase()), eq(partnersTable.status, "approved")));
  if (!p) {
    res.status(404).json({ error: "This invite code is not active" });
    return;
  }
  res.json(partnerToJson(p));
});

router.post("/partners/:partnerId/join", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = RequestMembershipParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid organisation" });
    return;
  }
  const [p] = await db.select().from(partnersTable)
    .where(and(eq(partnersTable.id, params.data.partnerId), eq(partnersTable.status, "approved")));
  if (!p) {
    res.status(404).json({ error: "Organisation not found" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user.id));
  if (!(user.membershipPartnerId === p.id && user.membershipStatus === "approved")) {
    await db.update(usersTable)
      .set({ membershipPartnerId: p.id, membershipStatus: p.ownerUserId === user.id ? "approved" : "pending" })
      .where(eq(usersTable.id, user.id));
  }
  res.json({ success: true });
});

router.post("/partners/:partnerId/members/:userId", async (req, res): Promise<void> => {
  const params = ReviewMemberParams.safeParse(req.params);
  const body = ReviewMemberBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const partner = await ownedPartner(req, res, params.data.partnerId);
  if (!partner) return;
  await db.update(usersTable)
    .set(body.data.approve ? { membershipStatus: "approved" } : { membershipStatus: null, membershipPartnerId: null })
    .where(and(
      eq(usersTable.id, params.data.userId),
      eq(usersTable.membershipPartnerId, partner.id),
      eq(usersTable.membershipStatus, "pending"),
    ));
  res.json({ success: true });
});

router.get("/admin/partners", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !(await isAdmin(req.user.id))) {
    res.status(403).json({ error: "Admins only" });
    return;
  }
  const rows = await db.select({ p: partnersTable, ownerName: usersTable.displayName })
    .from(partnersTable)
    .leftJoin(usersTable, eq(partnersTable.ownerUserId, usersTable.id))
    .orderBy(desc(partnersTable.createdAt));
  res.json(rows.map((r) => ({ partner: partnerToJson(r.p), contactEmail: r.p.contactEmail, ownerName: r.ownerName })));
});

router.post("/admin/partners/:partnerId/review", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !(await isAdmin(req.user.id))) {
    res.status(403).json({ error: "Admins only" });
    return;
  }
  const params = ReviewPartnerParams.safeParse(req.params);
  const body = ReviewPartnerBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const [p] = await db.update(partnersTable)
    .set({ status: body.data.status, reviewedAt: new Date() })
    .where(eq(partnersTable.id, params.data.partnerId))
    .returning();
  if (!p) {
    res.status(404).json({ error: "Organisation not found" });
    return;
  }
  res.json(partnerToJson(p));
});

export default router;
