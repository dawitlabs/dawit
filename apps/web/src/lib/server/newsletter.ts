import { BETTER_AUTH_SECRET, RESEND_API_KEY, RESEND_AUDIENCE_ID } from "astro:env/server";
import { sql } from "drizzle-orm";
import { Resend } from "resend";

import type { NewsletterStatus } from "../newsletter";
import { site } from "../../site";
import { getDatabase, isParticipationEnabled } from "./db";
import { rateLimit } from "./db/schema";
import { hasMail, sendAccountEmail } from "./mail";
import { openToken, pseudonym, sealToken, subscriberEmail } from "./newsletter-token";

/**
 * Whether a signup can complete: mail to send the confirmation, a secret to
 * seal it, an audience to add the reader to, and the database the rate limits
 * live in. Short of any one of them the box says signups are not open.
 */
export const isNewsletterOpen = Boolean(
  hasMail && BETTER_AUTH_SECRET && RESEND_AUDIENCE_ID && isParticipationEnabled,
);

const HOUR_MS = 60 * 60 * 1000;

/** Per network: generous for a household or an office, useless for a script. */
const PER_IP = { max: 5, windowMs: HOUR_MS };
/** Per address: stops the form being used to fill someone else's inbox. */
const PER_ADDRESS = { max: 3, windowMs: 24 * HOUR_MS };

const log = (event: string, fields: Record<string, string> = {}): void => {
  // eslint-disable-next-line no-console -- stdout is the only log sink a Vercel function has
  console.error(JSON.stringify({ event, ...fields }));
};

/**
 * Counts one attempt against a key and says whether it is over the limit.
 *
 * Kept in Better Auth's `rate_limit` table under a `newsletter:` prefix, so no
 * second table and no migration. A fixed window: the count restarts once the
 * window that began with the first attempt has passed. One statement, so two
 * requests racing on the same key cannot both read the old count.
 */
export async function isOverLimit(
  key: string,
  limit: { max: number; windowMs: number },
): Promise<boolean> {
  const db = getDatabase();
  if (!db) return true;

  const now = Date.now();
  const expired = sql`${rateLimit.lastRequest} < ${now - limit.windowMs}`;
  const [row] = await db
    .insert(rateLimit)
    .values({ id: key, key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimit.count} + 1 end`,
        lastRequest: sql`case when ${expired} then ${now} else ${rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: rateLimit.count });

  return (row?.count ?? Infinity) > limit.max;
}

/**
 * The first half of double opt-in: validates, rate limits, and mails a link.
 *
 * A known address and a new one get the same answer, and an address over its
 * own limit is told "sent" without anything being sent, so the form never
 * reveals who is subscribed or who has been tried.
 */
export async function requestSubscription(input: {
  email: unknown;
  trap: unknown;
  ip: string;
}): Promise<NewsletterStatus> {
  if (!isNewsletterOpen || !BETTER_AUTH_SECRET) return "closed";

  const parsed = subscriberEmail.safeParse(input.email);
  if (!parsed.success) return "invalid";
  /* Only a bot fills a field no person can see. It is told it succeeded. */
  if (typeof input.trap === "string" && input.trap !== "") return "sent";

  const email = parsed.data;
  try {
    if (await isOverLimit(`newsletter:ip:${pseudonym(BETTER_AUTH_SECRET, input.ip)}`, PER_IP)) {
      return "limited";
    }
    if (
      await isOverLimit(`newsletter:email:${pseudonym(BETTER_AUTH_SECRET, email)}`, PER_ADDRESS)
    ) {
      return "sent";
    }

    const token = sealToken(email, { secret: BETTER_AUTH_SECRET, now: Date.now() });
    const confirm = new URL("/api/newsletter/confirm", site.url);
    confirm.searchParams.set("token", token);

    await sendAccountEmail({
      to: email,
      subject: `Confirm your subscription to ${site.name}`,
      heading: "Confirm your subscription",
      body: `Press the button to get new articles from ${site.name} by email. If you did not ask for this, ignore this message and nothing more will arrive.`,
      action: { label: "Confirm subscription", url: confirm.href },
    });
    return "sent";
  } catch (error) {
    log("newsletter.request_failed", { error: error instanceof Error ? error.name : "unknown" });
    return "error";
  }
}

/**
 * The second half: a link that opens adds its address to the audience.
 *
 * Creating a contact that already exists fails, so that case falls back to
 * adding the existing contact to the audience. Confirming twice is harmless.
 */
export async function confirmSubscription(token: string): Promise<NewsletterStatus> {
  if (!isNewsletterOpen || !BETTER_AUTH_SECRET || !RESEND_AUDIENCE_ID) return "closed";

  const email = openToken(token, { secret: BETTER_AUTH_SECRET, now: Date.now() });
  if (email === null) return "expired";

  try {
    const contacts = new Resend(RESEND_API_KEY).contacts;
    const created = await contacts.create({
      email,
      unsubscribed: false,
      segments: [{ id: RESEND_AUDIENCE_ID }],
    });
    if (!created.error) return "confirmed";

    const added = await contacts.segments.add({ email, segmentId: RESEND_AUDIENCE_ID });
    if (!added.error) return "confirmed";

    log("newsletter.confirm_failed", { error: added.error.name, created: created.error.name });
    return "error";
  } catch (error) {
    log("newsletter.confirm_failed", { error: error instanceof Error ? error.name : "unknown" });
    return "error";
  }
}
