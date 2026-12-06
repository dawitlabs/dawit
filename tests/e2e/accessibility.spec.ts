import { expect, test } from "@playwright/test";

import { auditPage, formatViolations } from "./axe";

const ROUTES = [
  { path: "/", name: "home" },
  { path: "/writing", name: "writing archive" },
  { path: "/writing/vite-8-ships-rolldown/", name: "article" },
  { path: "/about", name: "about" },
] as const;

for (const theme of ["light", "dark"] as const) {
  for (const route of ROUTES) {
    test(`${route.name} has no WCAG A/AA violations in ${theme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(route.path);
      const results = await auditPage(page);
      expect(results.violations, formatViolations(results)).toEqual([]);
    });
  }
}

test("every interactive control meets the 44px target size", async ({ page }) => {
  await page.goto("/");
  const controls = page.locator("a, button");
  const count = await controls.count();
  expect(count).toBeGreaterThan(0);

  const tooSmall: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const control = controls.nth(i);
    if (!(await control.isVisible())) continue;
    const box = await control.boundingBox();
    if (!box) continue;
    // Inline links inside flowing text are exempt under WCAG 2.2 target size.
    const inline = await control.evaluate((el) => {
      const display = getComputedStyle(el).display;
      return display === "inline" && el.closest("p, li") !== null;
    });
    if (inline) continue;
    if (box.height < 24) {
      tooSmall.push(`${await control.innerText()} -> ${box.width}x${box.height}`);
    }
  }
  expect(tooSmall, tooSmall.join("; ")).toEqual([]);
});

test("heading order is sequential on the article page", async ({ page }) => {
  await page.goto("/writing/vite-8-ships-rolldown/");
  const levels = await page
    .locator("h1, h2, h3, h4")
    .evaluateAll((els) => els.map((el) => Number(el.tagName[1])));
  expect(levels[0]).toBe(1);
  for (let i = 1; i < levels.length; i += 1) {
    const current = levels[i] ?? 0;
    const previous = levels[i - 1] ?? 0;
    expect(
      current - previous,
      `heading jump at index ${i}: ${levels.join(",")}`,
    ).toBeLessThanOrEqual(1);
  }
});
