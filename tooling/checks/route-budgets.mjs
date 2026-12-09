#!/usr/bin/env node
/**
 * Route-aware byte budgets, measured per page from the built HTML.
 *
 * The old gate summed every JS chunk the build emitted, which charged an
 * article for code only the account page loads and could not tell a script
 * that blocks first paint from an island that hydrates when scrolled to. This
 * follows what each page actually references:
 *
 * - document: the HTML itself, inlined styles and scripts included;
 * - blocking CSS: stylesheets linked in <head>, which hold first paint;
 * - eager JS: module scripts, modulepreloads and `client:load` islands, plus
 *   everything they import statically;
 * - deferred JS: islands that hydrate on `visible`, `idle` or `media`, plus
 *   their static imports, minus anything already counted as eager.
 *
 * All sizes are gzip, the transfer encoding the CDN serves at minimum. Budgets
 * are in docs/specifications/PERFORMANCE_BUDGETS.md and are guards, not the
 * goal: the goal is the lab and field metrics named there.
 *
 * Usage: node tooling/checks/route-budgets.mjs [static-dir] [--json]
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { gzipSync } from "node:zlib";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const dir = args.find((arg) => !arg.startsWith("--")) ?? "apps/web/.vercel/output/static";
if (!existsSync(dir)) {
  console.error(`route-budgets: no build at ${dir}`);
  process.exit(2);
}

const KB = 1024;
/*
 * Per route class, in gzip bytes. Set at R01's measured values plus roughly
 * ten per cent (measurements: docs/engineering-journal/BLOG_APEX_R01.md).
 *
 * Eager JS is almost entirely the Svelte client runtime, pulled in on every
 * page by the theme toggle hydrating `client:load`. Module scripts do not
 * block first paint, and the article scores TBT 0, so it is held where it is
 * rather than chased; the cheaper design is recorded as an opportunity in
 * PERFORMANCE_BUDGETS.md. Interactive figures (R02) get their own per-figure
 * budget charged only to the articles that use them.
 */
const BUDGETS = {
  reading: { document: 13 * KB, blockingCss: 16 * KB, eagerJs: 28 * KB, deferredJs: 23 * KB },
  home: { document: 10 * KB, blockingCss: 12 * KB, eagerJs: 28 * KB, deferredJs: 16 * KB },
  utility: { document: 10 * KB, blockingCss: 12 * KB, eagerJs: 28 * KB, deferredJs: 16 * KB },
};

function classify(route) {
  if (route === "/") return "home";
  if (route === "/404.html" || route.startsWith("/privacy/") || route.startsWith("/terms/")) {
    return "utility";
  }
  return "reading";
}

const gz = (buffer) => gzipSync(buffer, { level: 9 }).byteLength;

function* pages(root) {
  for (const name of readdirSync(root)) {
    const path = join(root, name);
    if (statSync(path).isDirectory()) yield* pages(path);
    else if (name.endsWith(".html")) yield path;
  }
}

const fileFor = (url) => join(dir, url.split(/[?#]/)[0] ?? "");

/** A JS file plus every file it imports statically, as absolute paths. */
function graph(entry, seen = new Set()) {
  if (seen.has(entry) || !existsSync(entry)) return seen;
  seen.add(entry);
  const code = readFileSync(entry, "utf8");
  for (const match of code.matchAll(/(?:\bfrom\s*|\bimport\s*)["'](\.{1,2}\/[^"']+\.js)["']/g)) {
    graph(resolve(dirname(entry), match[1] ?? ""), seen);
  }
  return seen;
}

const sizeOf = (files) => [...files].reduce((sum, file) => sum + gz(readFileSync(file)), 0);

const results = [];
for (const file of pages(dir)) {
  const html = readFileSync(file, "utf8");
  const route = `/${relative(dir, file)}`.replace(/index\.html$/, "");
  const head = html.split("</head>")[0] ?? "";

  const blockingCss = new Set(
    [...head.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)]
      .filter((match) => !/media="print"/.test(match[0]))
      .map((match) => /href="([^"]+)"/.exec(match[0])?.[1])
      .filter(Boolean)
      .map(fileFor),
  );

  const eager = new Set();
  for (const match of html.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g)) {
    graph(fileFor(match[1] ?? ""), eager);
  }
  for (const match of html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g)) {
    graph(fileFor(match[1] ?? ""), eager);
  }

  const deferred = new Set();
  for (const match of html.matchAll(/<astro-island([^>]*)>/g)) {
    const attributes = match[1] ?? "";
    const directive = /\bclient="([^"]+)"/.exec(attributes)?.[1] ?? "load";
    const target = directive === "load" ? eager : deferred;
    for (const name of ["component-url", "renderer-url"]) {
      const url = new RegExp(`${name}="([^"]+)"`).exec(attributes)?.[1];
      if (url) graph(fileFor(url), target);
    }
  }
  for (const entry of eager) deferred.delete(entry);

  const routeClass = classify(route);
  const measured = {
    document: gz(Buffer.from(html)),
    blockingCss: sizeOf(blockingCss),
    eagerJs: sizeOf(eager),
    deferredJs: sizeOf(deferred),
  };
  const over = Object.entries(BUDGETS[routeClass])
    .filter(([key, limit]) => measured[key] > limit)
    .map(([key, limit]) => `${key} ${(measured[key] / KB).toFixed(2)} kB > ${limit / KB} kB`);
  results.push({ route, routeClass, ...measured, over });
}

results.sort((a, b) => a.route.localeCompare(b.route));

if (asJson) {
  console.log(JSON.stringify(results, null, 2));
} else {
  const k = (bytes) => (bytes / KB).toFixed(2).padStart(6);
  console.log("route                                         class    doc   css  eager  deferred");
  for (const row of results) {
    console.log(
      `${row.route.padEnd(45)} ${row.routeClass.padEnd(7)} ${k(row.document)} ${k(row.blockingCss)} ${k(row.eagerJs)} ${k(row.deferredJs)}${row.over.length ? `  OVER: ${row.over.join("; ")}` : ""}`,
    );
  }
}

const failing = results.filter((row) => row.over.length > 0);
if (failing.length > 0) {
  console.error(`route-budgets: ${failing.length} route(s) over budget`);
  process.exit(1);
}
if (!asJson) console.log(`route-budgets: ${results.length} routes within budget`);
