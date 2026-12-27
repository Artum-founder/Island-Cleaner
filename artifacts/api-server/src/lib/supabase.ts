/** The Supabase project: accounts and photos live there, next to the data. */
export const supabaseUrl = () => required("SUPABASE_URL").replace(/\/+$/, "");
/** The public (anon) key. Browsers use it to ask for sign-in codes. */
export const supabaseAnonKey = () => required("NEXT_PUBLIC_SUPABASE_ANON_KEY");

export function serviceHeaders(): Record<string, string> {
  const key = required("SUPABASE_SERVICE_ROLE_KEY");
  return { apikey: key, Authorization: `Bearer ${key}` };
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set.`);
  return value;
}
