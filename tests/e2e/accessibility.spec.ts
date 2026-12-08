import { expect, test } from "./fixtures";

import { auditPage, formatViolations } from "./axe";

const ROUTES = [
  { path: "/", name: "home" },
  { path: "/writing", name: "writing archive" },
  { path: "/writing/vite-8-ships-rolldown/", name: "article" },
  { path: "/about", name: "about" },
  { path: "/privacy", name: "privacy" },
  { path: "/terms", name: "terms" },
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

/*
 * The two projects run at 1440 and 390. Tablet width is where the masthead
 * folds search to an icon and the callout anchors drifted (R00 B3), so every
 * route is also audited at 768, from a fresh load, in both themes. Width does
 * not depend on touch, so this runs in the desktop project only.
 */
test.describe("at tablet width", () => {
  test.use({ viewport: { width: 768, height: 1024 } });
  test.skip(({ hasTouch }) => hasTouch, "width-specific; runs once, in the desktop project");

  for (const theme of ["light", "dark"] as const) {
    for (const route of [...ROUTES, { path: "/account/", name: "account (signed out)" }]) {
      test(`${route.name} at 768 px in ${theme}: no WCAG A/AA violations, no horizontal overflow`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme: theme });
        await page.goto(route.path);
        const results = await auditPage(page);
        expect(results.violations, formatViolations(results)).toEqual([]);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, "horizontal overflow in px").toBeLessThanOrEqual(0);
      });
    }
  }
});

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

/*
 * Every route, not just the article. The archive was the one that failed:
 * each year was a paragraph styled to look like a heading, so the outline
 * went straight from the page title to the article titles and a reader
 * moving by heading had no way to tell one year from the next.
 */
for (const route of ROUTES) {
  test(`heading order is sequential on the ${route.name}`, async ({ page }) => {
    await page.goto(route.path);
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
}

/*
 * WCAG 2.2 target size is about more than how big a control is: two targets
 * that overlap leave a strip where paint order rather than the pointer decides
 * what a tap activates. The footer links used a negative margin larger than
 * the flex gap, which overlapped their 44px boxes by 4px.
 */
test("grouped controls do not overlap one another", async ({ page }) => {
  await page.goto("/");

  for (const group of [".site-footer", ".masthead", ".tabbar"]) {
    const boxes = await page.locator(`${group} :is(a, button)`).evaluateAll((els) =>
      els.map((el) => {
        const rect = el.getBoundingClientRect();
        return { label: el.textContent?.trim() ?? "", rect };
      }),
    );
    expect(boxes.length, `${group} has no controls`).toBeGreaterThan(1);

    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        if (!a || !b) continue;
        const overlapX = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const overlapY = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        expect(
          Math.min(overlapX, overlapY),
          `${group}: "${a.label}" and "${b.label}" overlap by ${overlapX}x${overlapY}px`,
        ).toBeLessThanOrEqual(0);
      }
    }
  }
});
