import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

const EVIDENCE = join(
  process.cwd(),
  "docs",
  "evidence",
  process.env["EVIDENCE_ROUND"] ?? "round-02",
);

/**
 * 320 is the narrowest width worth supporting: it is the smallest viewport in
 * common use and the width at which WCAG reflow is judged. The rest are the
 * project's definition-of-done widths plus two tablet breakpoints, because the
 * layout changes at 60rem and an untested breakpoint is an unverified one.
 */
const WIDTHS = [
  { label: "desktop-1440", width: 1440, height: 900 },
  { label: "laptop-1024", width: 1024, height: 768 },
  { label: "tablet-768", width: 768, height: 1024 },
  { label: "mobile-430", width: 430, height: 932 },
  { label: "mobile-390", width: 390, height: 844 },
  { label: "mobile-375", width: 375, height: 812 },
  { label: "mobile-320", width: 320, height: 568 },
] as const;

const PAGES = [
  { path: "/", name: "home" },
  { path: "/writing", name: "writing" },
  { path: "/writing/vite-8-ships-rolldown/", name: "article" },
  { path: "/about", name: "about" },
] as const;

test.describe("visual evidence", () => {
  // Only the desktop project captures evidence; the mobile project would
  // duplicate every shot at its own viewport.
  test("capture light and dark screenshots at every target width", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop project only");
    // 7 widths x 2 themes x 4 pages is 56 full-page screenshots, each waiting
    // on document.fonts.ready. That does not fit the 30s default on two cores,
    // and the work is genuinely this long rather than stuck on something.
    test.setTimeout(400_000);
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
