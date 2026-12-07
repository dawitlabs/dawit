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
  /*
   * One probe per route, and each is a margin declared in @layer components
   * against `* { margin: 0 }` in @layer reset. If the layers invert, the
   * computed value is 0.
   *
   * The front page's and the article's probes are deliberately rules from their
   * own sheets, home.css and article.css, rather than from the shared one: a
   * page-specific stylesheet registering the layer order first is the exact
   * shape of the bug this file exists for. home.css is now inlined by Astro
   * into a <style> ahead of the shared <link>, which is that shape exactly.
   */
  const PAGES = [
    { path: "/", probe: ".home__section" },
    { path: "/writing/", probe: ".archive-year .index" },
    { path: "/writing/vite-8-ships-rolldown/", probe: ".article-tags" },
  ] as const;

  for (const { path, probe } of PAGES) {
    test(`components beats reset on ${path}`, async ({ page }) => {
      await page.goto(path);

      const margin = await page
        .locator(probe)
        .first()
        .evaluate((el) => getComputedStyle(el).marginBlockStart);
      expect(
        Number.parseFloat(margin),
        `${probe}: a components-layer margin must survive the reset`,
      ).toBeGreaterThan(0);

      const footer = await page
        .locator(".site-footer")
        .evaluate((el) => getComputedStyle(el).marginBlockStart);
      expect(Number.parseFloat(footer)).toBeGreaterThan(0);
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
