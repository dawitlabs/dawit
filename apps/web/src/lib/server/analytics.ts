import { and, countDistinct, eq } from "drizzle-orm";
import { createHash } from "node:crypto";

import { BETTER_AUTH_SECRET } from "astro:env/server";

import { getDatabase } from "./db";
import { pageEvent } from "./db/schema";

export type IncomingEvent = {
  kind: string;
  path: string;
  articleSlug: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  ref: string | null;
  outbound: string | null;
};

/**
 * The day-bucketed, non-reversible stand-in for a reader.
 *
 * The address and user agent never reach the database; only this digest does,
 * and tomorrow's digest for the same reader is different, so the table cannot
 * be used to follow anyone across days. The secret stops an outsider who knows
 * an address from recomputing the hash and finding that reader's rows.
 */
export function visitorHash(address: string, userAgent: string, now = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  return createHash("sha256")
    .update(`${day}:${address}:${userAgent}:${BETTER_AUTH_SECRET ?? ""}`)
    .digest("hex")
    .slice(0, 32);
}

/** The host alone, so a full referring URL with its own query never lands here. */
export function hostOf(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).hostname || null;
  } catch {
    return null;
  }
}

export async function recordEvent(event: IncomingEvent, visitor: string): Promise<void> {
  const db = getDatabase();
  if (!db) return;

  await db.insert(pageEvent).values({
    kind: event.kind,
    path: event.path,
    articleSlug: event.articleSlug,
    utmSource: event.utmSource,
    utmMedium: event.utmMedium,
    utmCampaign: event.utmCampaign,
    utmContent: event.utmContent,
    utmTerm: event.utmTerm,
    refHost: hostOf(event.ref),
    outboundHost: hostOf(event.outbound),
    visitor,
  });
}

/**
 * How many distinct visitors have viewed an article.
 *
 * Distinct rather than total rows, because `visitor` is a daily-rotating
 * hash: counting rows would count one reader once per day they return, which
 * is a different number from the one the page claims to show.
 */
export async function getViewCount(articleSlug: string): Promise<number> {
  const db = getDatabase();
  if (db === null) return 0;

  const rows = await db
    .select({ total: countDistinct(pageEvent.visitor) })
    .from(pageEvent)
    .where(and(eq(pageEvent.articleSlug, articleSlug), eq(pageEvent.kind, "view")));

  return rows[0]?.total ?? 0;
}
