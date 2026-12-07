import { defineConfig, devices } from "@playwright/test";

/** Fixed port so a stray server is easy to spot and stop. */
const PORT = 4322;
const BASE_URL = `http://127.0.0.1:${PORT}`;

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
    url: `${BASE_URL}/`,
    reuseExistingServer: true,
    timeout: 120_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
