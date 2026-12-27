import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pg-proxy";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

/**
 * Island Cleaner lives in a Supabase project that can be shared and is reached with the
 * service role key, so no database password is needed. Each query goes to one SQL function
 * (see ../supabase-setup.sql) that can only touch Island Cleaner's own schema.
 * Published app: island_cleaner. Preview: island_cleaner_dev.
 *
 * Every call is its own transaction, so db.transaction() is not available. Writes
 * that must succeed or fail together have to be a single SQL statement.
 */
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.");
}

const rpc = process.env.REPLIT_DEPLOYMENT ? "island_cleaner_sql" : "island_cleaner_dev_sql";
const endpoint = `${url.replace(/\/+$/, "")}/rest/v1/rpc/${rpc}`;

function literal(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  const text = value instanceof Date ? value.toISOString()
    : typeof value === "object" ? JSON.stringify(value)
    : String(value);
  // Safe because the SQL function runs with standard_conforming_strings on.
  return `'${text.replaceAll("'", "''")}'`;
}

async function run(query: string, params: unknown[], method: "all" | "execute") {
  // One pass, so a "$1" inside a user's text is never substituted again.
  const q = query.replace(/\$(\d+)/g, (_, n) => literal(params[Number(n) - 1]));
  const returnsRows = method === "all" || /^\s*(select|with)\b/i.test(query) || /\breturning\b/i.test(query);
  const mode = method === "all" ? "array" : returnsRows ? "object" : "run";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { apikey: key!, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ q, mode }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as { code?: string; message?: string };
    throw Object.assign(new Error(`Supabase query failed (${response.status}): ${error.message ?? response.statusText}`), {
      code: error.code,
    });
  }
  const rows = (await response.json()) as any[];
  // Raw queries return JSON, so turn their timestamp columns back into dates.
  if (mode === "object") {
    for (const row of rows) {
      for (const column of Object.keys(row)) {
        if (/(At|_at)$/.test(column) && typeof row[column] === "string") row[column] = new Date(row[column]);
      }
    }
  }
  return { rows };
}

const proxy = drizzle(run, { schema });
const execute = proxy.execute.bind(proxy);

// The app's code expects node-postgres shapes, where raw queries return { rows }.
export const db = Object.assign(proxy, {
  execute: async (query: ReturnType<typeof sql>) => ({ rows: await execute(query) }),
}) as unknown as NodePgDatabase<typeof schema>;

export * from "./schema";
