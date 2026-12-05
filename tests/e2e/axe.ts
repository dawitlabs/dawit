import { createRequire } from "node:module";

import type { AxeResults, RunOptions } from "axe-core";
import type { Page } from "@playwright/test";

const require = createRequire(import.meta.url);

declare global {
  interface Window {
    axe: { run: (context?: unknown, options?: RunOptions) => Promise<AxeResults> };
  }
}

/**
 * Runs axe-core inside the page. The library is injected from node_modules
 * rather than a CDN so the audit works offline and pins to our own version.
 */
export async function auditPage(page: Page): Promise<AxeResults> {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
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
