/**
 * Records what every interactive control actually renders, rather than what its
 * stylesheet says it should.
 *
 * For each control it reads the computed style at rest, under hover, while the
 * pointer is held down, and on keyboard focus, and reports only the properties
 * that changed between states. A control whose press state reports "no change"
 * gives the pointer no feedback, which is the defect this round exists to fix.
 *
 * Usage: node tooling/scripts/interaction-audit.mjs <out-dir> [shots]
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { chromium } from "@playwright/test";

const BASE = "http://127.0.0.1:4322";
const OUT = process.argv[2];
const SHOTS = process.argv[3] === "shots";

if (!OUT) {
  console.error("usage: interaction-audit.mjs <out-dir> [shots]");
  process.exit(1);
}

const ARTICLE = "/writing/vite-8-ships-rolldown/";

const CONTROLS = [
  { page: "/", sel: ".skip-link", note: "skip link" },
  { page: "/", sel: ".brand", note: "wordmark" },
  { page: "/", sel: "a.site-nav__link", note: "nav link" },
  { page: "/", sel: "span.site-nav__link--pending", note: "nav item without a page" },
  { page: "/", sel: ".theme-switch__option--dark", note: "theme switch segment" },
  { page: "/", sel: ".navbar__search", note: "search trigger" },
  { page: "/", sel: ".pill--solid", note: "hero primary pill" },
  { page: "/", sel: ".pill--solid svg", note: "hero pill arrow" },
  { page: "/", sel: ".pill--outline", note: "hero secondary pill" },
  { page: "/", sel: ".latest__all", note: "all-writing link" },
  { page: "/", sel: ".entry--lead", note: "lead card" },
  { page: "/", sel: ".entry--lead .entry__title a", note: "lead card link" },
  { page: "/", sel: ".latest__column .entry", note: "small card" },
  { page: "/", sel: ".site-footer a", note: "footer link" },
  { page: "/writing", sel: ".article-row", note: "archive row" },
  { page: "/writing", sel: ".article-row__link", note: "archive row link" },
  { page: ARTICLE, sel: ".toc__link", note: "contents link" },
  { page: ARTICLE, sel: ".prose p a", note: "inline prose link" },
  { page: ARTICLE, sel: ".prose pre", note: "code block" },
  { page: ARTICLE, sel: ".prose :not(pre) > code", note: "inline code" },
  { page: ARTICLE, sel: ".table-scroll", note: "table scroll region" },
  { page: ARTICLE, sel: ".prose h2", note: "article heading" },
  { page: ARTICLE, sel: ".code-copy", note: "code copy button" },
  { page: ARTICLE, sel: ".heading-anchor", note: "heading anchor" },
];

const PROPS = [
  "borderRadius",
  "cursor",
  "transitionProperty",
  "transitionDuration",
  "transitionTimingFunction",
  "boxShadow",
  "minHeight",
  "height",
  "width",
  "padding",
  "fontSize",
  "fontWeight",
  "letterSpacing",
  "backgroundColor",
  "color",
  "borderColor",
  "borderWidth",
  "outlineOffset",
  "textDecorationLine",
  "textDecorationColor",
  "textUnderlineOffset",
  "translate",
  "scale",
  "opacity",
];

/** Serialised in the page, so it takes its property list as an argument. */
function readState(el, props) {
  const cs = getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const out = { box: `${Math.round(rect.width)}x${Math.round(rect.height)}` };
  for (const prop of props) out[prop] = cs[prop];
  for (const pseudo of ["::before", "::after"]) {
    const ps = getComputedStyle(el, pseudo);
    if (ps.content !== "none") {
      out[`${pseudo} bg`] = ps.backgroundColor;
      out[`${pseudo} scale`] = ps.scale;
      out[`${pseudo} opacity`] = ps.opacity;
      out[`${pseudo} shadow`] = ps.boxShadow;
    }
  }
  return out;
}

function changed(before, after) {
  if (!after) return "not measured";
  const diff = {};
  for (const key of Object.keys(before)) {
    if (before[key] !== after[key]) diff[key] = `${before[key]} -> ${after[key]}`;
  }
  return Object.keys(diff).length > 0 ? diff : "NO FEEDBACK";
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
// A control that cannot be resolved is a finding, not a reason to spend 30s
// on it. Every wait here is for an element the page has already rendered.
page.setDefaultTimeout(8000);
const report = {};

for (const control of CONTROLS) {
  const key = `${control.note}  ${control.sel}`;
  try {
    await page.goto(BASE + control.page, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const el = page.locator(control.sel).first();
    if ((await el.count()) === 0) {
      report[key] = "ABSENT";
      continue;
    }

    await el.scrollIntoViewIfNeeded();
    const rest = await el.evaluate(readState, PROPS);

    let hover = null;
    try {
      await el.hover({ timeout: 2000 });
      await page.waitForTimeout(320);
      hover = await el.evaluate(readState, PROPS);
    } catch {
      // A control that cannot be hovered (covered by an overlay link) is
      // reported as unmeasured rather than as having no hover state.
    }

    let press = null;
    const box = await el.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(120);
      press = await el.evaluate(readState, PROPS);
      // Release away from the control so the press is cancelled rather than
      // completed: most of these are links, and a real click navigates the
      // page out from under the rest of the audit.
      await page.mouse.move(2, 2);
      await page.mouse.up();
    }

    const focus = await el.evaluate((node) => {
      node.focus?.();
      const cs = getComputedStyle(node);
      return {
        outline: cs.outline,
        outlineOffset: cs.outlineOffset,
        focusVisible: node.matches(":focus-visible"),
        focusable: node.matches(":focus"),
      };
    });

    report[key] = {
      rest,
      onHover: changed(rest, hover),
      onPress: changed(rest, press),
      onFocus: focus,
    };
  } catch (error) {
    report[key] = { ERROR: String(error).slice(0, 240) };
  }
}

await mkdir(OUT, { recursive: true });
await writeFile(join(OUT, "controls.json"), `${JSON.stringify(report, null, 2)}\n`);

if (SHOTS) {
  const PAGES = [
    ["/", "home"],
    ["/writing", "writing"],
    [ARTICLE, "article"],
  ];
  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme });
    for (const [width, label] of [
      [1440, "desktop-1440"],
      [390, "mobile-390"],
    ]) {
      await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
      for (const [path, name] of PAGES) {
        await page.goto(BASE + path, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: join(OUT, `${name}-${label}-${theme}.png`),
          fullPage: true,
        });
      }
    }
  }

  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 1440, height: 900 });

  const CROPS = [
    ["/", ".hero__actions", "crop-hero-actions"],
    ["/", ".site-header__inner", "crop-header"],
    ["/", ".latest__column .entry", "crop-card"],
    ["/", ".latest__head", "crop-latest-head"],
    [ARTICLE, ".code-block", "crop-codeblock"],
    [ARTICLE, ".toc", "crop-toc"],
    [ARTICLE, ".prose h2", "crop-heading"],
  ];
  for (const [path, sel, name] of CROPS) {
    await page.goto(BASE + path, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const el = page.locator(sel).first();
    if ((await el.count()) === 0) continue;
    await el.scrollIntoViewIfNeeded();
    await el.screenshot({ path: join(OUT, `${name}.png`) });
  }
}

await browser.close();
console.log(`interaction audit written to ${OUT}`);
