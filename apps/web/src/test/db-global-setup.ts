import { prepareTestDatabase } from "../../scripts/prepare-test-db.mjs";

/**
 * Recreates the test database from the migrations before the suite runs, so
 * every run starts from the schema production would have and from no data.
 * Fails loudly when Postgres cannot be reached.
 */
export default async function setup(): Promise<void> {
  const url = process.env["TEST_DATABASE_URL"];
  if (!url) {
    throw new Error(
      "TEST_DATABASE_URL is not set. The database suite needs a disposable Postgres, e.g. " +
        "TEST_DATABASE_URL=postgresql://blog:blog@localhost:55433/blog_test (pnpm db:up starts one).",
    );
  }
  await prepareTestDatabase(url);
}
