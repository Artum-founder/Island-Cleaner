import { pgTable, text, integer, timestamp, boolean, doublePrecision, index, uniqueIndex } from "drizzle-orm/pg-core";

export const partnersTable = pgTable("partners", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  description: text("description"),
  countryCode: text("country_code").notNull(),
  city: text("city").notNull(),
  address: text("address"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  website: text("website").notNull(),
  contactEmail: text("contact_email").notNull(),
  status: text("status").notNull().default("pending"),
  ownerUserId: text("owner_user_id").notNull(),
  referralCode: text("referral_code").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
});

export const rewardsTable = pgTable("rewards", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  partnerId: integer("partner_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  pointsCost: integer("points_cost").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const redemptionsTable = pgTable("redemptions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  rewardId: integer("reward_id").notNull(),
  partnerId: integer("partner_id").notNull(),
  userId: text("user_id").notNull(),
  code: text("code").notNull(),
  pointsCost: integer("points_cost").notNull(),
  status: text("status").notNull().default("issued"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  usedAt: timestamp("used_at", { withTimezone: true }),
}, (t) => [
  uniqueIndex("redemptions_partner_code_idx").on(t.partnerId, t.code),
  index("redemptions_user_idx").on(t.userId),
]);
