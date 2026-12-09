#!/usr/bin/env node
/**
 * Static CSP gate over the built HTML.
 *
 * For every page: a CSP <meta> must be present; script-src and style-src must
 * carry no 'unsafe-inline', 'unsafe-eval' or wildcard; and every inline
 * <script> and <style> must hash to a value the policy lists, or the browser
 * will refuse to run it. A page that would break under its own policy fails
 * the build instead of failing in a reader's browser.
 *
 * Usage: node tooling/checks/csp.mjs [static-dir]
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const dir = process.argv[2] ?? "apps/web/.vercel/output/static";
if (!existsSync(dir)) {
  console.error(`csp: no build at ${dir}`);
  process.exit(2);
}

function* pages(root) {
  for (const name of readdirSync(root)) {
    const path = join(root, name);
    if (statSync(path).isDirectory()) yield* pages(path);
    else if (name.endsWith(".html")) yield path;
  }
}

const sha = (text) => `'sha256-${createHash("sha256").update(text, "utf8").digest("base64")}'`;

const failures = [];
let checked = 0;

for (const file of pages(dir)) {
  const html = readFileSync(file, "utf8");
  const rel = `/${relative(dir, file)}`;
  checked += 1;

  const meta = /<meta http-equiv="content-security-policy" content="([^"]+)"/i.exec(html);
  if (!meta) {
    failures.push(`${rel}: no CSP meta element`);
    continue;
  }
  const directives = new Map(
    meta[1]
      .split(";")
      .map((part) => part.trim().split(/\s+/))
      .filter((parts) => parts[0])
      .map(([name, ...values]) => [name, values]),
  );

  for (const name of ["script-src", "style-src"]) {
    const values = directives.get(name) ?? [];
    for (const bad of ["'unsafe-inline'", "'unsafe-eval'", "*", "data:", "http:", "https:"]) {
      if (values.includes(bad)) failures.push(`${rel}: ${name} allows ${bad}`);
    }
  }
  if (!(directives.get("object-src") ?? []).includes("'none'")) {
    failures.push(`${rel}: object-src is not 'none'`);
  }

  const scriptHashes = new Set(directives.get("script-src") ?? []);
  for (const match of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attributes = match[1] ?? "";
    if (/type="application\/(ld\+)?json"/i.test(attributes)) continue;
    if (!scriptHashes.has(sha(match[2] ?? ""))) {
      failures.push(
        `${rel}: inline script not covered by script-src (${(match[2] ?? "").slice(0, 60).trim()}…)`,
      );
    }
  }

  const styleHashes = new Set(directives.get("style-src") ?? []);
  for (const match of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
    if (!styleHashes.has(sha(match[1] ?? ""))) {
      failures.push(`${rel}: inline style not covered by style-src`);
    }
  }
}

if (failures.length > 0) {
  console.error(`csp: ${failures.length} problem(s) in ${checked} pages`);
  for (const failure of failures.slice(0, 40)) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log(`csp: ${checked} pages, every inline script and style covered, no unsafe sources`);
