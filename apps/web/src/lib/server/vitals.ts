import { sql } from "drizzle-orm";
import { z } from "zod";

import type { Database } from "./db";

const VITAL_METRICS = ["LCP", "INP", "CLS"] as const;
export type VitalMetric = (typeof VITAL_METRICS)[number];

/** What the browser may send. Anything else in the payload fails validation. */
export const vitalsPayload = z.strictObject({
  path: z.string().min(1).max(200),
  metrics: z
    .array(
      z.strictObject({
        name: z.enum(VITAL_METRICS),
        value: z.number().finite().min(0).max(120_000),
      }),
    )
    .min(1)
    .max(3),
});

export const MAX_VITALS_BODY_BYTES = 2048;
const RETENTION_DAYS = 90;

/** Below this many page loads a percentile is noise, and none is reported. */
export const MIN_SAMPLES_FOR_PERCENTILE = 50;

const FIXED_ROUTES = new Set(["/", "/writing/", "/about/", "/privacy/", "/terms/", "/account/"]);

/**
 * A path reduced to a route the site actually has.
 *
 * Bounded so nobody can fill the table with invented paths: articles are kept
 * by slug only when published, tag pages collapse to one route, and anything
 * else, the 404 page included, is "other". Query strings and fragments are
 * never stored; the browser sends `location.pathname`, and this re-checks.
 */
export function normaliseRoute(path: string, publishedSlugs: ReadonlySet<string>): string {
  const pathname = path.split(/[?#]/)[0] ?? "";
  if (FIXED_ROUTES.has(pathname)) return pathname;

  const article = /^\/writing\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/.exec(pathname);
  if (article?.[1] && publishedSlugs.has(article[1])) return pathname;

  if (/^\/tags\/[a-z0-9-]+\/$/.test(pathname)) return "/tags/[tag]/";
  return "other";
}

/**
 * The upper edge of the histogram bucket a value falls in.
 *
 * Milliseconds for LCP and INP: 50 ms buckets to 1 s, 250 ms to 5 s, 1 s
 * beyond, capped at 30 s. CLS in thousandths, 0.01 wide, capped at 1.0. Fine
 * where the thresholds that matter sit (INP 200 ms, LCP 2.5 s, CLS 0.1).
 */
export function bucketFor(metric: VitalMetric, value: number): number {
  if (metric === "CLS") return Math.min(1000, Math.max(10, Math.ceil((value * 1000) / 10) * 10));
  const step = value <= 1000 ? 50 : value <= 5000 ? 250 : 1000;
  return Math.min(30_000, Math.max(step, Math.ceil(value / step) * step));
}

/**
 * Adds one page load's metrics to today's histograms.
 *
 * An upsert per metric: a count goes up by one and nothing else is written.
 * Roughly one write in fifty also deletes days past the retention period.
 */
export async function recordVitals(
  db: Database,
  route: string,
  metrics: { name: VitalMetric; value: number }[],
  now = new Date(),
): Promise<void> {
  const day = now.toISOString().slice(0, 10);

  for (const metric of metrics) {
    // Sequential on purpose: at most three tiny upserts, and one connection is enough.
    // oxlint-disable-next-line no-await-in-loop
    await db.execute(sql`
      insert into web_vital_bucket (day, route, metric, bucket, count)
      values (${day}, ${route}, ${metric.name}, ${bucketFor(metric.name, metric.value)}, 1)
      on conflict (day, route, metric, bucket) do update set count = web_vital_bucket.count + 1
    `);
  }

  if (Math.random() < 0.02) {
    await db.execute(
      sql`delete from web_vital_bucket where day < (current_date - ${RETENTION_DAYS}::int)`,
    );
  }
}

export type Percentile =
  | { status: "ok"; p75: number; samples: number }
  | { status: "insufficient"; samples: number };

/**
 * The 75th percentile from histogram buckets, as the bucket's upper edge.
 *
 * Refuses to answer below `MIN_SAMPLES_FOR_PERCENTILE` page loads rather than
 * report a p75 drawn from a handful of visits.
 */
export function p75FromBuckets(buckets: { bucket: number; count: number }[]): Percentile {
  const sorted = buckets.toSorted((a, b) => a.bucket - b.bucket);
  const samples = sorted.reduce((sum, entry) => sum + entry.count, 0);
  if (samples < MIN_SAMPLES_FOR_PERCENTILE) return { status: "insufficient", samples };

  const target = samples * 0.75;
  let running = 0;
  for (const entry of sorted) {
    running += entry.count;
    if (running >= target) return { status: "ok", p75: entry.bucket, samples };
  }
  return { status: "ok", p75: sorted.at(-1)?.bucket ?? 0, samples };
}
