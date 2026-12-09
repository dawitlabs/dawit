import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import type { AxeResults, RunOptions } from "axe-core";
import type { Page } from "@playwright/test";

const require = createRequire(import.meta.url);

declare global {
  interface Window {
    axe: { run: (context?: unknown, options?: RunOptions) => Promise<AxeResults> };
  }
}

const AXE_SOURCE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

/**
 * Runs axe-core inside the page. The library is read from node_modules rather
 * than a CDN so the audit works offline and pins to our own version.
 *
 * Evaluated, not added as a <script> tag: the site's Content Security Policy
 * blocks an injected inline script, which is the policy working. Evaluation
 * goes through the DevTools protocol, which page CSP does not govern, so the
 * audit runs against the page exactly as readers get it, policy included.
 */
export async function auditPage(page: Page): Promise<AxeResults> {
  await page.evaluate(AXE_SOURCE);
  return page.evaluate(() =>
    window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    }),
  );
}

export function formatViolations(results: AxeResults): string {
  return results.violations
    .map(
      (v) =>
        `[${v.impact ?? "unknown"}] ${v.id}: ${v.help}\n` +
        v.nodes.map((n) => `    ${n.target.join(" ")}`).join("\n"),
    )
    .join("\n");
}
