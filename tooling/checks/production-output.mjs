#!/usr/bin/env node
/**
 * Fails when a production build contains something readers must never be
 * served: the design labs, their libraries, or a browser error-tracking SDK.
 *
 * Usage: node tooling/checks/production-output.mjs [output-dir]
 * Default output dir: apps/web/.vercel/output
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.argv[2] ?? "apps/web/.vercel/output";
const staticDir = join(root, "static");

if (!existsSync(staticDir)) {
  console.error(`production-output: no build at ${staticDir}. Run the production build first.`);
  process.exit(2);
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

const FORBIDDEN_PATHS = [/^studio(\/|$)/, /^motion(\/|$)/];

/*
 * Signatures, not names: a chunk is hashed and can be called anything, but
 * these strings only exist inside the libraries themselves.
 */
const FORBIDDEN_CONTENT = [
  { label: "GSAP (motion lab)", pattern: /GreenSock|gsap\.registerPlugin/ },
  { label: "Lenis (motion lab)", pattern: /lenis-smooth|class Lenis/ },
  { label: "browser Sentry SDK", pattern: /sentry\.javascript\.browser|@sentry\/browser/ },
  { label: "session replay", pattern: /rrweb|replayIntegration/ },
];

const failures = [];

for (const file of walk(staticDir)) {
  const rel = relative(staticDir, file);
  if (FORBIDDEN_PATHS.some((pattern) => pattern.test(rel))) {
    failures.push(`lab route shipped: /${rel}`);
    continue;
  }
  if (!/\.(js|mjs|html)$/.test(rel)) continue;
  const text = readFileSync(file, "utf8");
  for (const { label, pattern } of FORBIDDEN_CONTENT) {
    if (pattern.test(text)) failures.push(`${label} found in /${rel}`);
  }
}

if (failures.length > 0) {
  console.error(`production-output: ${failures.length} problem(s)`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`production-output: clean (${staticDir})`);
