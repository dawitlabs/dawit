#!/usr/bin/env node
/**
 * Drops, recreates and migrates a disposable test database.
 *
 * Usage: node scripts/prepare-test-db.mjs <postgres-url>
 *
 * Refuses anything that is not on localhost and named like a test database,
 * so it cannot be pointed at Neon by a stray environment variable. Exits
 * non-zero with the reason when Postgres cannot be reached: a missing
 * database fails the run, it does not skip it.
 */
import { fileURLToPath } from "node:url";

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

export async function prepareTestDatabase(url) {
  const target = new URL(url);
  const name = target.pathname.slice(1);
  if (!["localhost", "127.0.0.1"].includes(target.hostname) || !/test/.test(name)) {
    throw new Error("refusing to prepare a non-local database, or one whose name lacks 'test'");
  }

  const admin = new URL(url);
  admin.pathname = "/postgres";
  const adminPool = new Pool({
    connectionString: admin.href,
    max: 1,
    connectionTimeoutMillis: 5000,
  });
  try {
    await adminPool.query(`drop database if exists "${name}" with (force)`);
    await adminPool.query(`create database "${name}"`);
  } catch (error) {
    throw new Error(
      `cannot reach Postgres at ${target.host} to prepare ${name}: ${String(error)}`,
      {
        cause: error,
      },
    );
  } finally {
    await adminPool.end();
  }

  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle(pool), {
      migrationsFolder: fileURLToPath(new URL("../drizzle/", import.meta.url)),
    });
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const url = process.argv[2];
  if (!url) {
    console.error("usage: prepare-test-db.mjs <postgres-url>");
    process.exit(2);
  }
  try {
    await prepareTestDatabase(url);
    console.log(`prepared ${new URL(url).pathname.slice(1)}`);
  } catch (error) {
    console.error(`prepare-test-db: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
