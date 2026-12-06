/**
 * Captures each control in all four of its states, and records short videos of
 * the interactions that a still cannot show.
 *
 * A screenshot of a button at rest proves nothing about how it behaves, which
 * is why this exists alongside the page-level evidence: every claim this round
 * makes about press, hover and focus has a frame behind it.
 *
 * Usage: node tooling/scripts/interaction-states.mjs <out-dir>
 */
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

import { chromium } from "@playwright/test";

const BASE = "http://127.0.0.1:4322";
const OUT = process.argv[2];
if (!OUT) {
  console.error("usage: interaction-states.mjs <out-dir>");
  process.exit(1);
}

const ARTICLE = "/writing/vite-8-ships-rolldown/";

/** `frame` is what gets photographed; `target` is what gets interacted with. */
const TARGETS = [
  { name: "pill-primary", page: "/", target: ".pill--solid", frame: ".hero__actions" },
  { name: "pill-secondary", page: "/", target: ".pill--outline", frame: ".hero__actions" },
  {
    name: "theme-switch",
    page: "/",
    target: ".theme-switch__option--dark",
    frame: ".theme-switch",
  },
  { name: "search-trigger", page: "/", target: ".navbar__search", frame: ".navbar" },
  { name: "nav-link", page: "/", target: "a.site-nav__link", frame: ".site-nav" },
  { name: "card", page: "/", target: ".latest__column .entry a", frame: ".latest__column .entry" },
  { name: "all-writing", page: "/", target: ".latest__all", frame: ".latest__all" },
  { name: "archive-row", page: "/writing", target: ".article-row__link", frame: ".article-row" },
  { name: "toc-link", page: ARTICLE, target: ".toc__link", frame: ".toc" },
  { name: "code-copy", page: ARTICLE, target: ".code-copy", frame: ".code-block" },
  { name: "heading-anchor", page: ARTICLE, target: ".heading-anchor", frame: ".prose h2" },
];

const browser = await chromium.launch();
await mkdir(OUT, { recursive: true });

const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();

for (const t of TARGETS) {
  await page.goto(BASE + t.page, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const target = page.locator(t.target).first();
  const frame = page.locator(t.frame).first();
  if ((await target.count()) === 0 || (await frame.count()) === 0) {
    console.log(`skipped ${t.name}: not present`);
    continue;
  }
  await frame.scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);

  const shot = (state) => frame.screenshot({ path: join(OUT, `state-${t.name}-${state}.png`) });

  await page.mouse.move(2, 2);
  await page.waitForTimeout(350);
  await shot("rest");

  await target.hover();
  await page.waitForTimeout(400);
  await shot("hover");

  const box = await target.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    // Long enough for the 80ms press to have fully landed.
    await page.waitForTimeout(160);
    await shot("press");
    // Released away from the control: a completed click would navigate.
    await page.mouse.move(2, 2);
    await page.mouse.up();
  }

  await page.mouse.move(2, 2);
  await target.evaluate((el) => el.focus());
  await page.waitForTimeout(300);
  await shot("focus");
}

await context.close();

// --- Recordings ---------------------------------------------------------
const videoDir = join(OUT, "recordings");
await rm(videoDir, { recursive: true, force: true });
await mkdir(videoDir, { recursive: true });

async function record(name, path, steps) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    permissions: ["clipboard-read", "clipboard-write"],
    recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } },
  });
  const p = await ctx.newPage();
  await p.goto(BASE + path, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await steps(p);
  const video = p.video();
  await ctx.close();
  if (video) {
    await video.saveAs(join(videoDir, `${name}.webm`));
    // Playwright writes the recording under a generated name and `saveAs`
    // copies rather than moves it, so the original is left behind.
    await video.delete();
  }
  console.log(`recorded ${name}.webm`);
}

await record("hero-buttons", "/", async (p) => {
  const solid = p.locator(".pill--solid");
  const outline = p.locator(".pill--outline");
  for (const pill of [solid, outline, solid]) {
    await pill.hover();
    await p.waitForTimeout(500);
    const box = await pill.boundingBox();
    // Three presses in a row: the third is a rapid repeat, which is where a
    // transition that restarts from its initial state shows itself.
    for (let i = 0; i < 3; i += 1) {
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await p.mouse.down();
      await p.waitForTimeout(140);
      await p.mouse.move(2, 2);
      await p.mouse.up();
      await p.waitForTimeout(260);
    }
  }
  await p.waitForTimeout(400);
});

await record("cards-and-theme", "/", async (p) => {
  await p.locator(".latest__column .entry a").first().hover();
  await p.waitForTimeout(700);
  await p.locator(".entry--lead .entry__title a").hover();
  await p.waitForTimeout(700);
  await p.mouse.move(2, 2);
  await p.waitForTimeout(400);
  const toggle = p.getByRole("button", { name: /toggle colour theme/i });
  await toggle.click();
  await p.waitForTimeout(900);
  await toggle.click();
  await p.waitForTimeout(900);
});

await record("code-copy", ARTICLE, async (p) => {
  const frame = p.locator(".code-block").first();
  await frame.scrollIntoViewIfNeeded();
  await p.waitForTimeout(400);
  await frame.hover();
  await p.waitForTimeout(600);
  const button = p.locator(".code-copy").first();
  await button.click();
  await p.waitForTimeout(1200);
  // Rapid repeat: the guard must stop the second click racing the first.
  await button.click();
  await button.click();
  await p.waitForTimeout(1600);
});

await record("keyboard-path", "/", async (p) => {
  for (let i = 0; i < 8; i += 1) {
    await p.keyboard.press("Tab");
    await p.waitForTimeout(420);
  }
});

await browser.close();
console.log(`states and recordings written to ${OUT}`);
