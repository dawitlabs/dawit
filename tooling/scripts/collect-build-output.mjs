#!/usr/bin/env node
/**
 * Moves the adapter's Build Output API directory to the repository root.
 *
 * The Astro Vercel adapter writes `.vercel/output` beside the Astro project,
 * which here is `apps/web`. Vercel looks for it at the deployment's root
 * directory, which is the repository root, so in a monorepo the two never meet
 * and nothing tells you: the build goes green, Vercel falls back to serving
 * whatever `outputDirectory` names, and every route 404s. That is exactly what
 * took the site down on 7 December 2026 for eleven minutes.
 *
 * The assertions below are the point of this script, not the move. A build
 * that produces no index.html must fail here rather than deploy an empty site.
 */
import { existsSync, rmSync, renameSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const from = join(root, "apps/web/.vercel/output");
const to = join(root, ".vercel/output");

function fail(message) {
  console.error(`collect-build-output: ${message}`);
  process.exit(1);
}

if (!existsSync(from)) {
  fail(
    `no adapter output at ${from}. Did the Vercel adapter run? A build with PREVIEW_ADAPTER=node writes dist/ instead.`,
  );
}

for (const required of ["config.json", "static"]) {
  if (!existsSync(join(from, required))) fail(`adapter output is missing ${required}`);
}

if (!existsSync(join(from, "static/index.html"))) {
  fail("adapter output has no static/index.html, so the site would 404 at the root");
}

if (existsSync(to)) rmSync(to, { recursive: true, force: true });
renameSync(from, to);

const pages = readdirSync(join(to, "static")).length;
console.log(`collect-build-output: ${pages} entries moved to .vercel/output/static`);
