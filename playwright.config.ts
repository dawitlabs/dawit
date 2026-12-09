import { defineConfig, devices } from "@playwright/test";

/** Fixed port so a stray server is easy to spot and stop. */
const PORT = 4322;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * A disposable database for the browser suite, recreated on every server
 * start by tooling/scripts/preview-server.sh. Never the development database.
 */
const E2E_DATABASE_URL =
  process.env["E2E_DATABASE_URL"] ?? "postgresql://blog:blog@localhost:55433/blog_e2e_test";

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  // This machine has 2 physical cores; parallel browsers make timings useless
  // and starve the rest of the system.
  workers: 1,
  fullyParallel: false,
  forbidOnly: true,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 30_000,
  expect: { timeout: 7_000 },

  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      // Chromium at phone width rather than the WebKit device preset: one
      // browser engine keeps the run affordable on two cores.
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: false,
        hasTouch: true,
      },
    },
  ],

  globalTeardown: "./tests/global-teardown.ts",

  // Tests run against the built output, which is what readers actually get.
  webServer: {
    command: `bash tooling/scripts/preview-server.sh ${PORT}`,
    /*
     * Mail off, whatever is in .env. The suite signs up @example.com
     * addresses, so a developer holding a live key would send real messages to
     * addresses that cannot receive them and collect the bounces against their
     * own sending domain. The accounts are marked verified directly in the
     * database, so nothing here needs mail to work.
     */
    env: {
      RESEND_API_KEY: "",
      SENTRY_DSN: "",
      E2E_DATABASE_URL,
      // The suite creates accounts through the email sign-up route.
      EMAIL_PASSWORD_SIGN_IN: "on",
      MODERATOR_USER_IDS: "e2e-moderator",
      /*
       * Participation and /account/ render only where a sign-in method exists,
       * and email is advertised only where mail works, which the line above
       * deliberately switches off. No spec performs an OAuth round trip, so
       * placeholders are enough to put the signed-out UI on screen, and being
       * set here they win over .env on every machine. Without them the suite
       * silently depended on a developer holding OAuth credentials: it passed
       * locally and five specs failed on a clean runner, where they render the
       * "no sign-in method" state instead.
       */
      GITHUB_CLIENT_ID: "e2e-only-not-a-secret",
      GITHUB_CLIENT_SECRET: "e2e-only-not-a-secret",
      GOOGLE_CLIENT_ID: "e2e-only-not-a-secret",
      GOOGLE_CLIENT_SECRET: "e2e-only-not-a-secret",
    },
    url: `${BASE_URL}/`,
    reuseExistingServer: true,
    timeout: 120_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
