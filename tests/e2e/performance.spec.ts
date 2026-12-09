import { mkdir, writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const ARTICLE = "/writing/vite-8-ships-rolldown/";
const EVIDENCE = "docs/evidence/round-01";

type ResourceSummary = {
  readonly count: number;
  readonly transferBytes: number;
  readonly decodedBytes: number;
};

type PageMetrics = {
  readonly url: string;
  readonly lcpMs: number;
  readonly cls: number;
  readonly fcpMs: number;
  readonly domContentLoadedMs: number;
  readonly byType: Record<string, ResourceSummary>;
  readonly totalTransferBytes: number;
  readonly requestCount: number;
};

async function collect(page: Page, path: string): Promise<PageMetrics> {
  // LCP is not retrievable with getEntriesByType: it is only delivered to a
  // PerformanceObserver, and only with buffered entries. The observer has to be
  // installed before navigation.
  await page.addInitScript(() => {
    const w = window as unknown as { lcpMeasurement: number };
    w.lcpMeasurement = -1;
    new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1);
      if (last) w.lcpMeasurement = last.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto(path, { waitUntil: "load" });
  // Layout shift and LCP keep arriving after load; LCP is only final once the
  // page stops changing, so settle before reading the buffered entries.
  await page.waitForTimeout(1200);

  return page.evaluate(() => {
    const lcp = (window as unknown as { lcpMeasurement: number }).lcpMeasurement;
    const paint = performance.getEntriesByName("first-contentful-paint")[0];
    const nav = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;

    let cls = 0;
    for (const entry of performance.getEntriesByType("layout-shift")) {
      const shift = entry as PerformanceEntry & { value: number; hadRecentInput: boolean };
      if (!shift.hadRecentInput) cls += shift.value;
    }

    const byType: Record<string, { count: number; transferBytes: number; decodedBytes: number }> =
      {};
    let totalTransferBytes = 0;
    const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    for (const r of resources) {
      const kind =
        r.name.endsWith(".woff2") || r.name.endsWith(".woff")
          ? "font"
          : r.name.endsWith(".css")
            ? "css"
            : r.name.endsWith(".js")
              ? "script"
              : r.initiatorType;
      const bucket = byType[kind] ?? { count: 0, transferBytes: 0, decodedBytes: 0 };
      bucket.count += 1;
      bucket.transferBytes += r.transferSize;
      bucket.decodedBytes += r.decodedBodySize;
      byType[kind] = bucket;
      totalTransferBytes += r.transferSize;
    }
    const documentBytes = nav?.transferSize ?? 0;
    totalTransferBytes += documentBytes;
    byType["document"] = {
      count: 1,
      transferBytes: documentBytes,
      decodedBytes: nav?.decodedBodySize ?? 0,
    };

    return {
      url: location.pathname,
      lcpMs: lcp >= 0 ? Math.round(lcp) : -1,
      cls: Number(cls.toFixed(4)),
      fcpMs: paint ? Math.round(paint.startTime) : -1,
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : -1,
      byType,
      totalTransferBytes,
      requestCount: resources.length + 1,
    };
  });
}

test.describe("performance budgets", () => {
  test("article page stays inside its budgets", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "measure once, on desktop");

    const metrics = await collect(page, ARTICLE);
    await mkdir(EVIDENCE, { recursive: true });
    await writeFile(
      `${EVIDENCE}/performance.json`,
      `${JSON.stringify({ measuredAt: new Date().toISOString(), note: "Lab measurement against a local astro preview server. Not field p75.", metrics }, null, 2)}\n`,
    );

    // Cumulative layout shift is meaningful locally: it does not depend on
    // network latency, only on whether the page reflows as it loads.
    expect(metrics.cls).toBeLessThanOrEqual(0.1);

    // Compressed JavaScript on a public article page. The directive's budget
    // is 100 kB; this asserts the real transferred bytes, not a bundler report.
    const script = metrics.byType["script"]?.transferBytes ?? 0;
    expect(script).toBeLessThan(100 * 1024);

    // A request count this low is the point of the architecture, so regressions
    // in it should fail rather than pass quietly.
    expect(metrics.requestCount).toBeLessThanOrEqual(12);

    // LCP on localhost has no network latency, so it measures rendering cost
    // only. A real 2.5s target cannot be proven here, but a slow render can be
    // caught: anything over 1s locally means the page itself is the problem.
    expect(metrics.lcpMs).toBeGreaterThan(0);
    expect(metrics.lcpMs).toBeLessThan(1000);
  });
});
