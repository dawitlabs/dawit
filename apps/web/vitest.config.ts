import { getViteConfig } from "astro/config";

/*
 * Through Astro's Vite config so server modules can import `astro:env` and
 * `astro:content` under test exactly as they do in a build. Unit tests only:
 * nothing here may need a database. Database tests are `*.db.test.ts` and run
 * under vitest.db.config.ts, which refuses to start without one.
 */
export default getViteConfig({
  test: {
    include: ["src/**/*.test.ts"],
    exclude: ["src/**/*.db.test.ts"],
    pool: "forks",
    maxWorkers: 2,
  },
});
