/**
 * Measures what interactions actually cost the main thread.
 *
 * Counters come from the Chrome DevTools Protocol rather than from a wall
 * clock, so "this does not cause layout" is a number rather than a claim.
 * The card test is a genuine A/B: the previous implementation is injected
 * over the current one and the same scripted interaction is run against both,
 * on the same page, in the same browser.
 *
 * Usage: node tooling/scripts/interaction-profile.mjs [out-file]
 */
import { writeFile } from "node:fs/promises";

import { chromium } from "@playwright/test";

const BASE = "http://127.0.0.1:4322";
const OUT = process.argv[2];
const CYCLES = 24;

/** The implementation this round replaced, restated so it can be measured. */
const PREVIOUS_CARD_CSS = `
  .entry::before { display: none !important; }
  .entry {
    transition:
      border-color 200ms cubic-bezier(0.33, 1, 0.68, 1),
      box-shadow 200ms cubic-bezier(0.33, 1, 0.68, 1),
      translate 200ms cubic-bezier(0.33, 1, 0.68, 1) !important;
  }
  .entry:has(a:hover) {
    translate: 0 -2px !important;
    box-shadow: var(--shadow-lg) !important;
  }
`;

function readMetrics(result) {
  const out = {};
  for (const { name, value } of result.metrics) out[name] = value;
  return out;
}

function delta(before, after, keys) {
  const out = {};
  for (const key of keys) out[key] = Number(((after[key] ?? 0) - (before[key] ?? 0)).toFixed(4));
  return out;
}

const COUNTERS = [
  "RecalcStyleCount",
  "RecalcStyleDuration",
  "LayoutCount",
  "LayoutDuration",
  "ScriptDuration",
  "TaskDuration",
];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const client = await context.newCDPSession(page);
await client.send("Performance.enable");

async function profile(label, interact) {
  // Settle before measuring, so nothing from the previous run lands in this one.
  await page.mouse.move(2, 2);
  await page.waitForTimeout(500);

  await page.evaluate(() => {
    const w = window;
    w.profileFrames = [];
    let last = performance.now();
    w.profileRunning = true;
    const tick = (now) => {
      w.profileFrames.push(now - last);
      last = now;
      if (w.profileRunning) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  const before = readMetrics(await client.send("Performance.getMetrics"));
  await interact();
  const after = readMetrics(await client.send("Performance.getMetrics"));

  const frames = await page.evaluate(() => {
    const w = window;
    w.profileRunning = false;
    const f = w.profileFrames.slice(2);
    f.sort((a, b) => a - b);
    return {
      count: f.length,
      medianMs: Number((f[Math.floor(f.length / 2)] ?? 0).toFixed(2)),
      worstMs: Number((f.at(-1) ?? 0).toFixed(2)),
      over20ms: f.filter((x) => x > 20).length,
    };
  });

  return { label, ...delta(before, after, COUNTERS), frames };
}

const results = [];

// --- Cards: the shadow technique, old against new ------------------------
await page.goto(`${BASE}/`, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);

const cardA = page.locator(".latest__column .entry a").first();
const cardB = page.locator(".entry--lead .entry__title a").first();

const hoverCards = async () => {
  for (let i = 0; i < CYCLES; i += 1) {
    await (i % 2 === 0 ? cardA : cardB).hover();
    await page.waitForTimeout(90);
    await page.mouse.move(700, 2);
    await page.waitForTimeout(90);
  }
};

// A warm-up pass that is measured and thrown away. The first burst on a fresh
// page carries first-paint and font settling, which would otherwise be
// attributed to whichever technique happened to run first.
await profile("warm-up (discarded)", hoverCards);

results.push(await profile(`card hover x${CYCLES}: shadow crossfade (this round)`, hoverCards));

const previous = await page.addStyleTag({ content: PREVIOUS_CARD_CSS });
await page.waitForTimeout(300);
results.push(
  await profile(`card hover x${CYCLES}: animated box-shadow + 2px lift (previous)`, hoverCards),
);
await previous.evaluate((el) => el.remove());
await page.waitForTimeout(300);

// The same measurement again, after the other technique has run, so the
// comparison cannot be an artefact of running order.
results.push(await profile(`card hover x${CYCLES}: shadow crossfade, repeated last`, hoverCards));

// --- Pills: hover and press ----------------------------------------------
const pill = page.locator(".pill--solid");
results.push(
  await profile(`pill hover and press x${CYCLES}`, async () => {
    const box = await pill.boundingBox();
    for (let i = 0; i < CYCLES; i += 1) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(70);
      await page.mouse.down();
      await page.waitForTimeout(70);
      await page.mouse.move(2, 2);
      await page.mouse.up();
      await page.waitForTimeout(70);
    }
  }),
);

// --- Theme toggle: a whole-document view transition ----------------------
const toggle = page.getByRole("button", { name: /toggle colour theme/i });
results.push(
  await profile("theme switch x6 (document view transition)", async () => {
    for (let i = 0; i < 6; i += 1) {
      await toggle.click();
      await page.waitForTimeout(700);
    }
  }),
);

// --- Code block: scroll-driven edges -------------------------------------
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE}/writing/vite-8-ships-rolldown/`, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const pre = page.locator(".code-block pre").first();
await pre.scrollIntoViewIfNeeded();
results.push(
  await profile("code block scrolled end to end x12 (scroll-driven edges)", async () => {
    for (let i = 0; i < 12; i += 1) {
      await pre.evaluate((el, n) => {
        el.scrollLeft = n % 2 === 0 ? el.scrollWidth : 0;
      }, i);
      await page.waitForTimeout(120);
    }
  }),
);

await browser.close();

const report = { measuredAt: new Date().toISOString(), cycles: CYCLES, results };
const text = results
  .map(
    (r) =>
      `${r.label}\n` +
      `    recalc: ${r.RecalcStyleCount} (${(r.RecalcStyleDuration * 1000).toFixed(1)}ms)   ` +
      `layout: ${r.LayoutCount} (${(r.LayoutDuration * 1000).toFixed(1)}ms)\n` +
      `    main-thread task time: ${(r.TaskDuration * 1000).toFixed(1)}ms   ` +
      `script: ${(r.ScriptDuration * 1000).toFixed(1)}ms\n` +
      `    frames: ${r.frames.count}, median ${r.frames.medianMs}ms, worst ${r.frames.worstMs}ms, ${r.frames.over20ms} over 20ms`,
  )
  .join("\n\n");
console.log(text);
if (OUT) await writeFile(OUT, `${JSON.stringify(report, null, 2)}\n`);
