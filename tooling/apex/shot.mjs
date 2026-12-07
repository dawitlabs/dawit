import { chromium } from "@playwright/test";
const [path, theme, w, out] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
const ctx = await b.newContext({
  viewport: { width: Number(w), height: 900 },
  deviceScaleFactor: 1,
});
await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
const p = await ctx.newPage();
const errs = [];
p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 120)));
p.on("pageerror", (e) => errs.push("PAGEERROR " + e.message.slice(0, 120)));
await p.goto("http://localhost:4321" + path, { waitUntil: "networkidle" });
await p.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 600) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 60));
  }
  window.scrollTo(0, 0);
});
await p.waitForTimeout(500);
await p.screenshot({ path: out, fullPage: true });
const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
console.log(JSON.stringify({ path, theme, w, overflow: over, errs }));
await b.close();
