import { fileURLToPath } from "node:url";

import { getViteConfig } from "astro/config";

/*
 * Database integration tests, against a disposable local Postgres.
 *
 * `TEST_DATABASE_URL` is required: the global setup refuses to start without
 * it, or with anything that is not a local database named like a test one, so
 * a missing database is a failed run with a message, never a suite that
 * quietly skips and reports green. The URL is forced into DATABASE_URL for
 * the process so the modules under test cannot reach any other database; with
 * no URL it is blanked, so nothing falls back to a developer's .env.
 */
process.env["DATABASE_URL"] = process.env["TEST_DATABASE_URL"] ?? "";
process.env["MODERATOR_USER_IDS"] = "test-moderator";
/*
 * Well-formed but fake, so the mail code takes its "configured" path. Every
 * test that reaches a send replaces the transport first; a send that slipped
 * through would be refused by Resend for an unknown key, never delivered.
 */
process.env["RESEND_API_KEY"] = "re_test_never_sent_000";
process.env["MAIL_FROM_ADDRESS"] = "noreply@example.test";

export default getViteConfig({
  test: {
    include: ["src/**/*.db.test.ts"],
    globalSetup: [fileURLToPath(new URL("./src/test/db-global-setup.ts", import.meta.url))],
    pool: "forks",
    maxWorkers: 1,
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
