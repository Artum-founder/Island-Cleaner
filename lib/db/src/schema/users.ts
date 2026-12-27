import { pgTable, text, integer, timestamp, boolean, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  username: text("username").unique(),
  displayName: text("display_name"),
  email: text("email"),
  profileImageUrl: text("profile_image_url"),
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  totalCleanups: integer("total_cleanups").notNull().default(0),
  totalReports: integer("total_reports").notNull().default(0),
  streakDays: integer("streak_days").notNull().default(0),
  lastActivityAt: timestamp("last_activity_at", { withTimezone: true }),
  teamId: integer("team_id"),
  homeLat: doublePrecision("home_lat"),
  homeLng: doublePrecision("home_lng"),
  countryCode: text("country_code"),
  city: text("city"),
  cityLat: doublePrecision("city_lat"),
  cityLng: doublePrecision("city_lng"),
  onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
  pointsSpent: integer("points_spent").notNull().default(0),
  referredByPartnerId: integer("referred_by_partner_id"),
  membershipPartnerId: integer("membership_partner_id"),
  membershipStatus: text("membership_status"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ createdAt: true, updatedAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
