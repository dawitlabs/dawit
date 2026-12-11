import type { APIRoute } from "astro";
import { z } from "zod";

import { recordEvent, visitorHash } from "../../lib/server/analytics";
import { PAGE_EVENT_KINDS } from "../../lib/server/db/schema";
import { isParticipationEnabled } from "../../lib/server/db";
import { isPublishedArticle } from "../../lib/server/participation";

export const prerender = false;

/*
 * Every field is bounded and optional-by-default. This endpoint takes writes
 * from anyone with the URL, so the only thing standing between a stranger and
 * the table is this schema: anything longer than a real value is a payload,
 * not a measurement.
 */
const short = z.string().trim().min(1).max(120);

const body = z.object({
  kind: z.enum(PAGE_EVENT_KINDS),
  path: z.string().trim().min(1).max(512).startsWith("/"),
  articleSlug: short.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).nullish(),
  utmSource: short.nullish(),
  utmMedium: short.nullish(),
  utmCampaign: short.nullish(),
  utmContent: short.nullish(),
  utmTerm: short.nullish(),
  ref: z.string().trim().max(512).nullish(),
  outbound: z.string().trim().max(512).nullish(),
});

/*
 * 204 whatever happens. A beacon has no one to tell: the reader is already on
 * the next page, and an error code here would only hand a prober a way to
 * learn whether the database is up.
 */
const done = (): Response => new Response(null, { status: 204 });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!isParticipationEnabled) return done();

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return done();
  /* Otherwise any slug becomes a row, and an article's public view count is whatever a script sends. */
  if (parsed.data.articleSlug && !(await isPublishedArticle(parsed.data.articleSlug)))
    return done();

  const visitor = visitorHash(clientAddress ?? "", request.headers.get("user-agent") ?? "");

  try {
    await recordEvent(
      {
        kind: parsed.data.kind,
        path: parsed.data.path,
        articleSlug: parsed.data.articleSlug ?? null,
        utmSource: parsed.data.utmSource ?? null,
        utmMedium: parsed.data.utmMedium ?? null,
        utmCampaign: parsed.data.utmCampaign ?? null,
        utmContent: parsed.data.utmContent ?? null,
        utmTerm: parsed.data.utmTerm ?? null,
        ref: parsed.data.ref ?? null,
        outbound: parsed.data.outbound ?? null,
      },
      visitor,
    );
  } catch {
    // A measurement that cannot be stored is not worth failing a page over.
  }

  return done();
};
