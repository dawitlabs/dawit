import { type Metric, onCLS, onINP, onLCP } from "web-vitals";

/**
 * Field Core Web Vitals, sent once per page load to this site's own endpoint.
 *
 * Only loaded when `PUBLIC_WEB_VITALS` is "on" (see BaseLayout). Sends the
 * path and three numbers: no cookie, no identifier, no query string, no user
 * agent beyond what any request carries. The server keeps histograms only.
 */
const pending = new Map<Metric["name"], number>();
let sent = false;

function record(metric: Metric): void {
  pending.set(metric.name, metric.value);
}

function flush(): void {
  if (sent || pending.size === 0) return;
  sent = true;
  const metrics = [...pending].map(([name, value]) => ({ name, value }));
  const body = JSON.stringify({ path: location.pathname, metrics });
  navigator.sendBeacon("/api/vitals", new Blob([body], { type: "application/json" }));
}

export function startVitals(): void {
  onLCP(record);
  onINP(record);
  onCLS(record);

  // INP and CLS are final only when the page is hidden, which is also the last
  // moment a page can reliably send anything.
  addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
  addEventListener("pagehide", flush);
}
