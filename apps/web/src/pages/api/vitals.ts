import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { PUBLIC_WEB_VITALS } from "astro:env/client";

import { getDatabase } from "../../lib/server/db";
import { readJsonBody } from "../../lib/server/http";
import { addressKey, consumeQuota, QUOTAS } from "../../lib/server/rate-limit";
import {
  MAX_VITALS_BODY_BYTES,
  normaliseRoute,
  recordVitals,
  vitalsPayload,
} from "../../lib/server/vitals";

export const prerender = false;

let publishedSlugs: Set<string> | undefined;

const accepted = (): Response => new Response(null, { status: 204 });

/**
 * `POST /api/vitals`: one page load's LCP, INP and CLS, sent with
 * `navigator.sendBeacon` when the page is hidden.
 *
 * Off unless `PUBLIC_WEB_VITALS` is "on", and then a 404 rather than an
 * error, so a disabled deployment looks like one without the route. No cookie
 * is read or set. The address is used only as a daily-salted hash for the
 * rate limit and is never stored with the measurement.
 */
export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (PUBLIC_WEB_VITALS !== "on") return new Response(null, { status: 404 });

  const db = getDatabase();
  if (!db) return accepted();

  const body = await readJsonBody(request, MAX_VITALS_BODY_BYTES);
  if (!body.ok) return new Response(null, { status: body.reason === "too-large" ? 413 : 400 });
  const parsed = vitalsPayload.safeParse(body.value);
  if (!parsed.success) return new Response(null, { status: 400 });

  const quota = await consumeQuota(db, QUOTAS.vitals, addressKey(clientAddress));
  // Accepted and dropped: a client being limited gains nothing from learning so.
  if (!quota.allowed) return accepted();

  publishedSlugs ??= new Set(
    (await getCollection("articles", ({ data }) => !data.draft)).map((article) => article.id),
  );

  await recordVitals(db, normaliseRoute(parsed.data.path, publishedSlugs), parsed.data.metrics);
  return accepted();
};
