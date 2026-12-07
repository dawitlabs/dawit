import { defineConfig } from "drizzle-kit";

/*
 * Migrations are SQL files in the repository, generated from the schema and
 * reviewed in a diff. `drizzle-kit push` is deliberately not wired into a
 * script: it diffs the schema straight against a live database, which is
 * convenient locally and is how a column gets dropped on Neon without anyone
 * having read the statement that did it.
 */
export default defineConfig({
  schema: "./src/lib/server/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env["DATABASE_URL"] ?? "postgresql://blog:blog@localhost:55433/blog",
  },
  strict: true,
  verbose: true,
});
