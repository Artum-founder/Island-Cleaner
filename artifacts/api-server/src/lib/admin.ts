import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

/**
 * Admins are the verified sign-in emails listed in SUPERADMIN_EMAIL (commas between several).
 * All admin permission checks go through here, so a shared role system can replace it later.
 */
export async function isAdmin(userId: string): Promise<boolean> {
  const admins = (process.env.SUPERADMIN_EMAIL ?? "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  if (!admins.length) return false;
  const [user] = await db.select({ email: usersTable.email }).from(usersTable).where(eq(usersTable.id, userId));
  return !!user?.email && admins.includes(user.email.toLowerCase());
}
