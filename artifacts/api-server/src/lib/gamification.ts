import { eq, sql } from "drizzle-orm";
import { db, usersTable, achievementsTable, userAchievementsTable } from "@workspace/db";
import { logger } from "./logger";

const ACHIEVEMENTS = [
  { key: "first_report", name: "First Responder", description: "Report your first trash spot", iconEmoji: "📸", xpReward: 100 },
  { key: "first_cleanup", name: "Clean Start", description: "Complete your first cleanup", iconEmoji: "🧹", xpReward: 150 },
  { key: "five_cleanups", name: "Keep It Clean", description: "Complete 5 cleanups", iconEmoji: "♻️", xpReward: 200 },
  { key: "twenty_cleanups", name: "City Guardian", description: "Complete 20 cleanups", iconEmoji: "🛡️", xpReward: 500 },
  { key: "hundred_cleanups", name: "Island Hero", description: "Complete 100 cleanups", iconEmoji: "🏆", xpReward: 2000 },
  { key: "ten_reports", name: "Spotter Elite", description: "Report 10 trash spots", iconEmoji: "👀", xpReward: 250 },
  { key: "level_5", name: "Rising Guardian", description: "Reach level 5", iconEmoji: "⭐", xpReward: 100 },
  { key: "level_10", name: "Eco Champion", description: "Reach level 10", iconEmoji: "🌟", xpReward: 300 },
  { key: "level_20", name: "Island Legend", description: "Reach level 20", iconEmoji: "💎", xpReward: 1000 },
  { key: "streak_7", name: "Week Warrior", description: "Maintain a 7-day streak", iconEmoji: "🔥", xpReward: 350 },
];

export async function ensureAchievementsExist(): Promise<void> {
  for (const a of ACHIEVEMENTS) {
    await db.execute(sql`
      INSERT INTO achievements (key, name, description, icon_emoji, xp_reward)
      VALUES (${a.key}, ${a.name}, ${a.description}, ${a.iconEmoji}, ${a.xpReward})
      ON CONFLICT (key) DO NOTHING
    `);
  }
}

export function levelFromXp(xp: number): number {
  return Math.floor(1 + Math.sqrt(xp / 100));
}

export async function updateStreak(userId: string): Promise<void> {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) return;

  const now = new Date();
  const last = user.lastActivityAt ? new Date(user.lastActivityAt) : null;

  let newStreak = user.streakDays;

  if (!last) {
    newStreak = 1;
  } else {
    const diffMs = now.getTime() - last.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) {
      // Same day — keep streak as-is
    } else if (diffDays === 1) {
      // Consecutive day — increment
      newStreak = user.streakDays + 1;
    } else {
      // Gap — reset
      newStreak = 1;
    }
  }

  await db.update(usersTable)
    .set({ streakDays: newStreak, lastActivityAt: now })
    .where(eq(usersTable.id, userId));
}

/** Atomic so concurrent awards never overwrite each other. Negative amounts reverse an award. */
export async function awardXP(userId: string, amount: number, reason: string): Promise<void> {
  const newXp = sql`GREATEST(${usersTable.xp} + ${amount}, 0)`;
  await db.update(usersTable)
    .set({ xp: newXp, level: sql`FLOOR(1 + SQRT((${newXp}) / 100.0))::int` })
    .where(eq(usersTable.id, userId));
  logger.info({ userId, amount, reason }, "XP awarded");
}

export async function checkAchievements(userId: string): Promise<void> {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) return;

  const existingResult = await db.execute(sql`
    SELECT a.key FROM user_achievements ua JOIN achievements a ON ua.achievement_id = a.id WHERE ua.user_id = ${userId}
  `);
  const earnedKeys = new Set(existingResult.rows.map((r: any) => r.key));

  const toCheck: { key: string; condition: boolean }[] = [
    { key: "first_report", condition: user.totalReports >= 1 },
    { key: "first_cleanup", condition: user.totalCleanups >= 1 },
    { key: "five_cleanups", condition: user.totalCleanups >= 5 },
    { key: "twenty_cleanups", condition: user.totalCleanups >= 20 },
    { key: "hundred_cleanups", condition: user.totalCleanups >= 100 },
    { key: "ten_reports", condition: user.totalReports >= 10 },
    { key: "level_5", condition: user.level >= 5 },
    { key: "level_10", condition: user.level >= 10 },
    { key: "level_20", condition: user.level >= 20 },
    { key: "streak_7", condition: user.streakDays >= 7 },
  ];

  for (const { key, condition } of toCheck) {
    if (condition && !earnedKeys.has(key)) {
      const achievementResult = await db.execute(sql`SELECT id, xp_reward FROM achievements WHERE key = ${key}`);
      if (achievementResult.rows.length > 0) {
        const ach = achievementResult.rows[0] as any;
        await db.execute(sql`
          INSERT INTO user_achievements (user_id, achievement_id)
          VALUES (${userId}, ${ach.id})
          ON CONFLICT DO NOTHING
        `);
        if (ach.xp_reward > 0) {
          await awardXP(userId, ach.xp_reward, `achievement: ${key}`);
        }
        logger.info({ userId, achievement: key }, "Achievement earned");
      }
    }
  }
}
