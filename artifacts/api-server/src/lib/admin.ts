import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

/** Platform admins are listed in the ADMIN_EMAILS env var (comma separated). */
export async function isAdmin(userId: string): Promise<boolean> {
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) return false;
  const [user] = await db
    .select({ email: usersTable.email })
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  return !!user?.email && allowed.includes(user.email.toLowerCase());
}
