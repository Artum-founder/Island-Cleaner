import { pgTable, text, integer, timestamp, real, boolean, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const trashSpotsTable = pgTable("trash_spots", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  severity: text("severity").notNull().default("medium"),
  status: text("status").notNull().default("active"),
  imageBeforeUrl: text("image_before_url").notNull(),
  title: text("title"),
  description: text("description"),
  confirmCount: integer("confirm_count").notNull().default(0),
  xpReward: integer("xp_reward").notNull().default(150),
  reportedBy: text("reported_by").notNull(),
  reportXp: integer("report_xp").notNull().default(25),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const trashSpotVotesTable = pgTable("trash_spot_votes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  spotId: integer("spot_id").notNull(),
  userId: text("user_id").notNull(),
  vote: text("vote").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("trash_spot_votes_user_spot_idx").on(t.userId, t.spotId),
]);

export const cleanupReportsTable = pgTable("cleanup_reports", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  spotId: integer("spot_id").notNull(),
  userId: text("user_id").notNull(),
  imageAfterUrl: text("image_after_url").notNull(),
  verificationCount: integer("verification_count").notNull().default(0),
  verified: text("verified").notNull().default("false"),
  isFirstCleaner: boolean("is_first_cleaner").notNull().default(false),
  xpAwarded: integer("xp_awarded").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const cleanupVotesTable = pgTable("cleanup_votes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  cleanupId: integer("cleanup_id").notNull(),
  userId: text("user_id").notNull(),
  vote: text("vote").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("cleanup_votes_user_cleanup_idx").on(t.userId, t.cleanupId),
]);

export const insertTrashSpotSchema = createInsertSchema(trashSpotsTable).omit({ createdAt: true, updatedAt: true });
export type InsertTrashSpot = z.infer<typeof insertTrashSpotSchema>;
export type TrashSpot = typeof trashSpotsTable.$inferSelect;
export type CleanupReport = typeof cleanupReportsTable.$inferSelect;
