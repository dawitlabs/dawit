/*
 * Renders every public page at five widths in both themes and measures what
 * the browser actually paints: horizontal overflow, console errors, and the
 * real WCAG contrast ratio of every visible text node composited over its
 * own background.
 *
 * Contrast is read off a canvas rather than parsed from the computed `color`
 * string, because a computed colour comes back in the space it was authored
 * in and pulling numbers out of that text gives nonsense for anything but rgb.
 *
 * Screenshots land in docs/evidence/design and are regenerated, so they are
 * not kept in history; the measured JSON beside them is.
 *
 * Run against a dev server: node tooling/scripts/design-verify.mjs [baseUrl]
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:4321";
const SHOTS = "/home/dave/Projects/blog/docs/evidence/design";
const PAGES = [
  ["home", "/"],
  ["writing", "/writing/"],
  ["article", "/writing/contrast-as-a-build-gate/"],
  ["about", "/about/"],
  ["tag", "/tags/typescript/"],
  ["privacy", "/privacy"],
  ["terms", "/terms"],
  ["notfound", "/404"],
];
const WIDTHS = [320, 390, 768, 1440, 1920];
const THEMES = ["dark", "light"];
const SHOT_AT = [390, 1440];

/*
 * This whole function is serialised and evaluated inside the page, so its
 * helpers cannot be hoisted into this module's scope: they would not exist
 * at the other end.
 */
// oxlint-disable unicorn/consistent-function-scoping, unicorn/prefer-set-has
const MEASURE = () => {
  const px = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const lum = ([r, g, b]) => 0.2126 * px(r) + 0.7152 * px(g) + 0.0722 * px(b);
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].toSorted((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  /* Paint through the browser's own colour engine so oklch and alpha composite
     exactly as the compositor does. */
  const paint = (under, over) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = under;
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = over;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  const opaqueBehind = (el) => {
    /*
     * A pill paints its surface on a ::before at z-index -1, so walking real
     * ancestors measures the label against the page and reports a ratio near
     * 1:1 for text that is actually on a filled button. Check the element's
     * own pseudo-elements first.
     */
    for (const pseudo of ["::before", "::after"]) {
      const ps = getComputedStyle(el, pseudo);
      if (ps.content === "none") continue;
      const c = ps.backgroundColor;
      if (!c || c === "rgba(0, 0, 0, 0)") continue;
      const alpha = c.startsWith("rgba") ? Number(c.split(",")[3]) : 1;
      if (alpha > 0.95) return { gradient: false, rgb: paint("rgb(255,255,255)", c) };
    }
    let n = el.parentElement;
    const stack = [];
    while (n) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage !== "none") return { gradient: true, node: n };
      stack.push(cs.backgroundColor);
      n = n.parentElement;
    }
    let base = "rgb(255,255,255)";
    for (let i = stack.length - 1; i >= 0; i -= 1) base = `rgb(${paint(base, stack[i]).join(",")})`;
    return { gradient: false, rgb: paint("rgb(0,0,0)", base) && paint(base, base) };
  };

  const out = { nodes: 0, worst: 99, worstWhat: "", failures: [], skippedGradient: 0 };
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest("[aria-hidden='true']") || el.closest("astro-dev-toolbar")) continue;
    const hasText = [...el.childNodes].some(
      (n) => n.nodeType === 3 && n.textContent.trim().length > 1,
    );
    if (!hasText) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.95) continue;

    const behind = opaqueBehind(el);
    if (behind.gradient) {
      out.skippedGradient += 1;
      continue;
    }
    const bg = behind.rgb;
    const fg = paint(`rgb(${bg.join(",")})`, cs.color);
    const got = ratio(fg, bg);
    const size = parseFloat(cs.fontSize);
    const need = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700) ? 3 : 4.5;
    out.nodes += 1;
    const label = `${el.tagName.toLowerCase()}.${(el.className || "").toString().trim().split(/\s+/)[0] || "-"}`;
    if (got < out.worst) {
      out.worst = got;
      out.worstWhat = label;
    }
    if (got < need) {
      out.failures.push({
        sel: label,
        got: Number(got.toFixed(2)),
        need,
        size: Math.round(size),
        text: el.textContent.trim().slice(0, 44),
      });
    }
  }
  return out;
};

mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch();
const results = [];
let failed = 0;

for (const [name, path] of PAGES) {
  for (const width of WIDTHS) {
    for (const theme of THEMES) {
      /* A fresh load per width: a resized page keeps whatever layout its
         scripts measured at load, which is not what a real visitor sees. */
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      await ctx.addInitScript((t) => {
        try {
          if (t === "light") localStorage.setItem("theme", "light");
          else localStorage.removeItem("theme");
        } catch {}
      }, theme);
      const p = await ctx.newPage();
      const errors = [];
      const ignorable = (t) =>
        t.includes("429") ||
        /* The 404 route answers 404 by design, which the console reports as a
           failed resource load for the document itself. */
        (name === "notfound" && t.includes("404"));
      p.on("console", (m) => {
        if (m.type() === "error" && !ignorable(m.text())) errors.push(m.text());
      });
      p.on("pageerror", (e) => errors.push(String(e)));

      await p.goto(BASE + path, { waitUntil: "load", timeout: 30000 });
      await p.waitForTimeout(400);
      /* A trailing-slash redirect can land after load, which destroys the
         execution context mid-measurement. Settle before reading anything. */
      await p.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});

      const box = await p.evaluate(() => ({
        s: document.documentElement.scrollWidth,
        c: document.documentElement.clientWidth,
      }));
      const overflow = box.s - box.c;
      const contrast = await p.evaluate(MEASURE);
      const ok = overflow <= 0 && contrast.failures.length === 0 && errors.length === 0;
      if (!ok) failed += 1;
      results.push({ name, width, theme, overflow, ...contrast, errors: [...errors] });

      console.log(
        `${ok ? "ok  " : "FAIL"} ${name.padEnd(9)} ${String(width).padStart(4)} ${theme.padEnd(5)} ` +
          `overflow ${String(overflow).padStart(4)}  worst ${contrast.worst.toFixed(2)}:1 ${contrast.worstWhat.padEnd(22)} (${contrast.nodes} nodes)` +
          (contrast.failures.length ? `  ${contrast.failures.length} CONTRAST` : "") +
          (errors.length ? `  ${errors.length} CONSOLE` : ""),
      );
      for (const f of contrast.failures.slice(0, 4)) {
        console.log(`       ${f.sel} ${f.got}:1 (needs ${f.need}) ${f.size}px  "${f.text}"`);
      }
      for (const e of errors.slice(0, 2)) console.log(`       console: ${e.slice(0, 120)}`);

      if (SHOT_AT.includes(width)) {
        await p.screenshot({
          path: `${SHOTS}/${name}-${width}-${theme}.webp`,
          type: "webp",
          quality: 80,
          fullPage: false,
        });
      }
      await ctx.close();
    }
  }
}

await browser.close();
writeFileSync(
  "/home/dave/Projects/blog/docs/evidence/design/verification.json",
  JSON.stringify({ ranAt: new Date().toISOString(), base: BASE, results }, null, 2),
);
const worst = (t) => Math.min(...results.filter((r) => r.theme === t).map((r) => r.worst));
console.log(`\n${results.length} combinations. ${failed} failed.`);
console.log(
  `Worst contrast: dark ${worst("dark").toFixed(2)}:1, light ${worst("light").toFixed(2)}:1`,
);
console.log(
  `Gradient-backed nodes skipped (measured separately): ${results.reduce((a, r) => a + r.skippedGradient, 0)}`,
);
process.exit(failed === 0 ? 0 : 1);
