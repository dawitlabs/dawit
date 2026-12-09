import { expect, test as base } from "@playwright/test";

export { expect };
export type { Locator, Page } from "@playwright/test";

type Violation = { directive: string; blocked: string; sample: string };

declare global {
  interface Window {
    blogCspViolations?: Violation[];
  }
}

/**
 * Every spec runs under the site's Content Security Policy and fails on any
 * violation it records.
 *
 * The policy is a <meta> element on static pages, which browsers do not allow
 * to be report-only, so this is the report-only phase: the whole suite, both
 * themes and every viewport, has to run without a single violation before the
 * policy is trusted to enforce. A spec that provokes violations on purpose
 * opts out with `test.use({ allowCspViolations: true })`.
 */
export const test = base.extend<{ allowCspViolations: boolean; cspGuard: void }>({
  allowCspViolations: [false, { option: true }],
  cspGuard: [
    async ({ page, allowCspViolations }, use) => {
      await page.addInitScript(() => {
        window.blogCspViolations = [];
        document.addEventListener("securitypolicyviolation", (event) => {
          window.blogCspViolations?.push({
            directive: event.effectiveDirective,
            blocked: event.blockedURI,
            sample: event.sample,
          });
        });
      });

      await use();

      if (allowCspViolations || page.isClosed()) return;
      const violations = await page
        .evaluate(() => window.blogCspViolations ?? [])
        .catch((): Violation[] => []);
      expect(violations, "Content-Security-Policy violations on this page").toEqual([]);
    },
    { auto: true },
  ],
});
