#!/usr/bin/env node
/**
 * Proves the migrations apply, roll back and re-apply on a disposable
 * database, and that the 0003 rollback refuses once an account was deleted.
 *
 * Usage: MIGRATION_TEST_DATABASE_URL=postgresql://.../blog_migrate pnpm --filter @blog/web db:roundtrip
 *
 * The database named in the URL is dropped and recreated, so the script
 * refuses any URL that is not on localhost or whose database name does not
 * contain "test" or "migrate". It never reads DATABASE_URL.
 */
import { mkdtempSync, readFileSync, writeFileSync, cpSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

const url = process.env["MIGRATION_TEST_DATABASE_URL"];
if (!url) {
  console.error("migration-roundtrip: MIGRATION_TEST_DATABASE_URL is not set. Refusing to guess.");
  process.exit(2);
}
const target = new URL(url);
const name = target.pathname.slice(1);
if (!["localhost", "127.0.0.1"].includes(target.hostname) || !/test|migrate/.test(name)) {
  console.error("migration-roundtrip: refusing a non-local or non-test database.");
  process.exit(2);
}

const folder = new URL("../drizzle/", import.meta.url).pathname;
const rollback = readFileSync(
  join(folder, "rollback/0003_account_deletion_and_hardening.down.sql"),
  "utf8",
);

const admin = new URL(url);
admin.pathname = "/postgres";
const adminPool = new Pool({ connectionString: admin.href, max: 1 });
await adminPool.query(`drop database if exists "${name}"`);
await adminPool.query(`create database "${name}"`);
await adminPool.end();

const pool = new Pool({ connectionString: url, max: 2 });
const db = drizzle(pool);
const steps = [];
const step = (label, ok, detail = "") => {
  steps.push({ label, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`);
};
const count = async (sql) => Number((await pool.query(sql)).rows[0].count);

try {
  // Pre-0003 state: a copy of the folder whose journal stops at 0002.
  const before = mkdtempSync(join(tmpdir(), "blog-mig-"));
  mkdirSync(join(before, "meta"));
  const journal = JSON.parse(readFileSync(join(folder, "meta/_journal.json"), "utf8"));
  const pre = journal.entries.filter((entry) => entry.idx < 3);
  for (const entry of pre)
    cpSync(join(folder, `${entry.tag}.sql`), join(before, `${entry.tag}.sql`));
  writeFileSync(join(before, "meta/_journal.json"), JSON.stringify({ ...journal, entries: pre }));
  await migrate(db, { migrationsFolder: before });
  step("apply 0000-0002", true);

  await pool.query(`
    insert into "user"(id, name, email, email_verified) values
      ('u1', 'A', 'a@example.test', true), ('u2', 'B', 'b@example.test', true);
    insert into comment(id, article_slug, author_id, body, body_html)
      values ('00000000-0000-0000-0000-000000000001', 'x', 'u1', 'hi', '<p>hi</p>');
    insert into comment(id, article_slug, author_id, parent_id, depth, body, body_html)
      values ('00000000-0000-0000-0000-000000000002', 'x', 'u2', '00000000-0000-0000-0000-000000000001', 1, 're', '<p>re</p>');
  `);

  await migrate(db, { migrationsFolder: folder });
  step("apply 0003 over existing data", (await count("select count(*) from comment")) === 2);

  await pool.query(rollback);
  step(
    "roll back 0003, data intact, journal row removed",
    (await count("select count(*) from comment")) === 2 &&
      (await count("select count(*) from drizzle.__drizzle_migrations")) === pre.length,
  );

  await migrate(db, { migrationsFolder: folder });
  step(
    "re-apply 0003",
    (await count("select count(*) from drizzle.__drizzle_migrations")) === journal.entries.length,
  );

  await pool.query(
    `update comment set status = 'deleted', body = '', body_html = '', author_id = null where author_id = 'u1'`,
  );
  await pool.query(`delete from "user" where id = 'u1'`);
  let refused = false;
  try {
    await pool.query(rollback);
  } catch (error) {
    refused = /rollback refused/.test(String(error));
    await pool.query("rollback").catch(() => {});
  }
  step("rollback refuses after an account deletion", refused);
  step(
    "the other reader's reply survived the deletion",
    (await count(
      `select count(*) from comment where author_id = 'u2' and status = 'visible' and parent_id is not null`,
    )) === 1,
  );
} catch (error) {
  step("unexpected error", false, String(error));
} finally {
  await pool.end();
}

const failed = steps.filter((s) => !s.ok).length;
console.log(`migration-roundtrip: ${steps.length - failed}/${steps.length} passed`);
process.exit(failed === 0 ? 0 : 1);
