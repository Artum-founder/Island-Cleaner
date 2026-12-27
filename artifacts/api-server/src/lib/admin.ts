/**
 * The single superadmin, identified by the sign-in account id in SUPERADMIN_USER_ID.
 * All admin permission checks go through here, so a shared role system can replace it later.
 */
export async function isAdmin(userId: string): Promise<boolean> {
  const superadmin = process.env.SUPERADMIN_USER_ID?.trim();
  return !!superadmin && userId === superadmin;
}
