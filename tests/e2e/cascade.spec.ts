import { expect, test } from "@playwright/test";

/**
 * Cascade layer order is established by first appearance across the whole
 * document, not by the `@layer` statement in any one file. A page-specific
 * stylesheet is linked ahead of the shared one, so when that statement is
 * absent the page's own layer registers first and becomes the lowest
 * priority, and `@layer reset` quietly beats `@layer components`.
 *
 * It failed silently: the build passed, the rules were in the shipped CSS,
 * and only margins declared in components went missing, and only on the
 * pages that carry a stylesheet of their own.
 */
test.describe("cascade layers", () => {
  const PAGES = ["/", "/writing/", "/writing/vite-8-ships-rolldown/"] as const;

  for (const path of PAGES) {
    test(`components beats reset on ${path}`, async ({ page }) => {
      await page.goto(path);

      // A negative margin declared in @layer components against
      // `* { margin: 0 }` in @layer reset. If the layers invert, this is 0.
      const footerLink = await page
        .locator(".site-footer a")
        .first()
        .evaluate((el) => getComputedStyle(el).marginInlineStart);
      expect(footerLink, "a components-layer margin must survive the reset").toBe("-12px");

      const dock = await page
        .locator(".navdock")
        .evaluate((el) => getComputedStyle(el).marginBlockEnd);
      expect(Number.parseFloat(dock)).toBeGreaterThan(0);
    });
  }

  test("the layer order is declared before the first stylesheet", async ({ page }) => {
    await page.goto("/");
    const order = await page.evaluate(() => {
      const seen: string[] = [];
      for (const sheet of document.styleSheets) {
        try {
          for (const rule of sheet.cssRules) {
            if (rule.constructor.name === "CSSLayerStatementRule") {
              seen.push(...(rule as CSSLayerStatementRule).nameList);
            }
          }
        } catch {
          // A cross-origin sheet cannot be read and carries none of ours.
        }
      }
      return seen;
    });
    expect(order.indexOf("components")).toBeGreaterThan(order.indexOf("reset"));
  });
});
