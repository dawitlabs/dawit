import { createHash } from "node:crypto";

import { sql } from "drizzle-orm";

import type { Database } from "./db";

export type Quota = { name: string; max: number; windowSeconds: number };

/** Every application limit in one place, so they can be read and reviewed together. */
export const QUOTAS = {
  comment: { name: "comment", max: 5, windowSeconds: 600 },
  reaction: { name: "reaction", max: 60, windowSeconds: 60 },
  library: { name: "library", max: 60, windowSeconds: 60 },
  preferences: { name: "preferences", max: 20, windowSeconds: 60 },
  accountDeletion: { name: "account-deletion", max: 5, windowSeconds: 3600 },
  moderation: { name: "moderation", max: 60, windowSeconds: 60 },
  vitals: { name: "vitals", max: 30, windowSeconds: 60 },
} as const satisfies Record<string, Quota>;

export type QuotaResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

/**
 * A network address as a quota key, without storing the address.
 *
 * Hashed with a salt that changes daily, so a row cannot be joined to an
 * address or to the same address on another day. The rows themselves are
 * pruned after a day.
 */
export function addressKey(address: string, now = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  return createHash("sha256").update(`${day}:${address}`).digest("base64url").slice(0, 22);
}

/**
 * Counts one request against `quota` for `subject` and says whether it may
 * proceed.
 *
 * One statement: the insert, the window reset and the increment happen under
 * the row lock `ON CONFLICT DO UPDATE` takes, so concurrent requests from
 * every serverless instance are serialised on the same row and exactly `max`
 * of them are allowed per window. A count-then-insert, which this replaces
 * for comments, lets a burst through between the read and the write.
 */
export async function consumeQuota(
  db: Database,
  quota: Quota,
  subject: string,
  now = new Date(),
): Promise<QuotaResult> {
  const windowMs = quota.windowSeconds * 1000;
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  const key = `${quota.name}:${subject}`;

  const result = await db.execute<{ count: number }>(sql`
    insert into request_quota (key, window_start, count)
    values (${key}, ${windowStart.toISOString()}, 1)
    on conflict (key) do update set
      count = case
        when request_quota.window_start = excluded.window_start then request_quota.count + 1
        else 1
      end,
      window_start = excluded.window_start
    returning count
  `);

  // Roughly one write in fifty also clears windows that ended over a day ago.
  if (Math.random() < 0.02) {
    await db.execute(sql`delete from request_quota where window_start < now() - interval '1 day'`);
  }

  const count = Number(result.rows[0]?.count ?? Number.POSITIVE_INFINITY);
  if (count <= quota.max) return { allowed: true };

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((windowStart.getTime() + windowMs - now.getTime()) / 1000),
  );
  return { allowed: false, retryAfterSeconds };
}
