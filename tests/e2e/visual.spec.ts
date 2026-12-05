import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

const EVIDENCE = join(process.cwd(), "docs", "evidence", "round-01");

/** Widths from the project's definition of done, plus a desktop reference. */
const WIDTHS = [
  { label: "desktop-1440", width: 1440, height: 900 },
  { label: "mobile-430", width: 430, height: 932 },
  { label: "mobile-390", width: 390, height: 844 },
  { label: "mobile-375", width: 375, height: 812 },
] as const;

const PAGES = [
  { path: "/", name: "home" },
  { path: "/writing", name: "writing" },
  { path: "/writing/vite-8-ships-rolldown/", name: "article" },
] as const;

test.describe("visual evidence", () => {
  // Only the desktop project captures evidence; the mobile project would
  // duplicate every shot at its own viewport.
  test("capture light and dark screenshots at every target width", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop project only");
    await mkdir(EVIDENCE, { recursive: true });

    for (const theme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: theme });
      for (const size of WIDTHS) {
        await page.setViewportSize({ width: size.width, height: size.height });
        for (const target of PAGES) {
          await page.goto(target.path);
          await page.waitForLoadState("networkidle");
          // Settle webfont swap so shots are not captured mid-FOUT.
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({
            path: join(EVIDENCE, `${target.name}-${size.label}-${theme}.png`),
            fullPage: true,
          });
        }
      }
    }
  });

  test("no horizontal overflow at any target width", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop project only");
    const overflowing: string[] = [];
    for (const size of WIDTHS) {
      await page.setViewportSize({ width: size.width, height: size.height });
      for (const target of PAGES) {
        await page.goto(target.path);
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        // A 1px rounding allowance; anything more is a real layout break.
        if (scrollWidth > size.width + 1) {
          overflowing.push(`${target.name} @ ${size.label}: ${scrollWidth}px > ${size.width}px`);
        }
      }
    }
    expect(overflowing, overflowing.join("; ")).toEqual([]);
  });

  test("article measure stays within the specified reading width", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop project only");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/writing/vite-8-ships-rolldown/");
    const width = await page
      .locator(".prose p")
      .first()
      .evaluate((el) => el.getBoundingClientRect().width);
    // The directive specifies roughly 680-740px, subject to testing.
    expect(width).toBeGreaterThan(600);
    expect(width).toBeLessThan(780);
  });
});
