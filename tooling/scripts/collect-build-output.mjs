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
 * where nothing answers the site root must fail here rather than deploy an
 * empty site.
 */
import { existsSync, readFileSync, rmSync, renameSync, readdirSync } from "node:fs";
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

/**
 * Whether anything serves "/".
 *
 * It used to be enough to look for `static/index.html`, because every page
 * was prerendered. The home feed now reads notes from the database and is
 * server-rendered, so there is no file at the root and the adapter emits a
 * route to the function instead. Checking for the file would fail a build
 * that is perfectly good; checking for neither would miss the outage this
 * script exists to prevent.
 *
 * So the question is the one the original check was really asking: does a
 * request for "/" reach something other than the 404 fallback?
 */
function rootIsServed(output) {
  if (existsSync(join(output, "static/index.html"))) return true;

  const config = JSON.parse(readFileSync(join(output, "config.json"), "utf8"));
  for (const route of config.routes ?? []) {
    if (typeof route.src !== "string") continue;

    let matches = false;
    try {
      matches = new RegExp(route.src).test("/");
    } catch {
      /* A route this script cannot parse is not one it will vouch for. */
      continue;
    }
    if (!matches) continue;

    /* The first route that matches wins, so a 404 here means 404 at the root. */
    return route.status !== 404;
  }
  return false;
}

if (!rootIsServed(from)) {
  fail("nothing serves the site root: no static/index.html and no route for / ahead of the 404");
}

if (existsSync(to)) rmSync(to, { recursive: true, force: true });
renameSync(from, to);

const pages = readdirSync(join(to, "static")).length;
console.log(`collect-build-output: ${pages} entries moved to .vercel/output/static`);
