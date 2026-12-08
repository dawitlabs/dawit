import { attachDatabasePool } from "@vercel/functions";
import { DATABASE_URL } from "astro:env/server";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

export type Database = ReturnType<typeof createDatabase>;

/**
 * Whether participation is configured at all.
 *
 * With no database there is no sign-in, no comment and no reaction, and the
 * reading path is unaffected. Pages read this to decide whether to render a
 * participation section rather than rendering a dead one.
 */
export const isParticipationEnabled = Boolean(DATABASE_URL);

function createDatabase(url: string) {
  const pool = new Pool({
    connectionString: url,
    /*
     * Small on purpose. Each serverless instance holds its own pool, so the
     * ceiling that matters is instances multiplied by this number, measured
     * against Neon's connection limit rather than against one process's
     * appetite. Participation is a handful of queries per page view.
     */
    max: 4,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
    /*
     * No query here should take more than milliseconds. A ceiling means a
     * hung connection gives its pooled client back instead of holding one of
     * the four until the platform kills the instance.
     */
    query_timeout: 10_000,
  });

  /*
   * Vercel suspends an idle Fluid Compute instance rather than killing it.
   * Without this the pool's sockets are left open across the suspend and the
   * database sees connections that will never be used again.
   */
  attachDatabasePool(pool);

  return drizzle(pool, { schema });
}

let instance: Database | undefined;

/**
 * One round trip, for the health check. `select 1` touches no table. The
 * caller bounds how long it waits; the pool's `query_timeout` bounds how long
 * the client stays checked out if the caller has already given up.
 */
export async function pingDatabase(): Promise<void> {
  const db = getDatabase();
  if (!db) throw new Error("database not configured");
  await db.$client.query("select 1");
}

/**
 * The database, or null when participation is not configured.
 *
 * Returns null rather than throwing so a caller has to handle the disabled
 * case explicitly: the reading path must keep working when this is absent, and
 * a thrown error at module load would take the whole route down with it.
 */
export function getDatabase(): Database | null {
  if (!DATABASE_URL) return null;
  instance ??= createDatabase(DATABASE_URL);
  return instance;
}
