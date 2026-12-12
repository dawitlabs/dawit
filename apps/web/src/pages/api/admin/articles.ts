import type { APIRoute } from "astro";
import { z } from "zod";

import { ARTICLE_SLUG, articleSchema, SLUG_MAX } from "../../../lib/article-schema";
import { deleteDraft, saveDraft } from "../../../lib/server/article-drafts";
import { publishArticle, type PublishStatus } from "../../../lib/server/article-repo";
import { requireAdminApi } from "../../../lib/server/studio";

export const prerender = false;

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  });

const BODY_MAX = 200_000;
/** A share card is about 50 kB; this is room, and well inside what a function accepts. */
const CARD_MAX = 1_500_000;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const slug = z.string().max(SLUG_MAX).regex(ARTICLE_SLUG, "The address can hold a-z, 0-9 and -.");

/* A draft may be unfinished in any way, so this only bounds it. */
const draft = z.object({
  id: z.uuid(),
  article: slug.nullable(),
  content: z.object({
    title: z.string().max(200),
    description: z.string().max(500),
    category: z.string().max(60),
    tags: z.array(z.string().min(1).max(40)).max(12),
    slug: z.string().max(SLUG_MAX),
    body: z.string().max(BODY_MAX),
    featured: z.boolean(),
    publishedAt: z.iso.datetime().nullable(),
    updatedAt: z.iso.datetime().nullable(),
    version: z.string().max(64).nullable(),
  }),
});

const publication = draft.extend({
  card: z.base64().max(CARD_MAX),
  /** Whether readers are told it was updated today. */
  markUpdated: z.boolean(),
});

/** 1200 by 630, which every page's tags promise. Width and height sit at fixed places in a PNG. */
function readCard(base64: string): Buffer | null {
  const card = Buffer.from(base64, "base64");
  const isCard =
    card.length > 24 &&
    card.subarray(0, 8).equals(PNG) &&
    card.readUInt32BE(16) === 1200 &&
    card.readUInt32BE(20) === 630;
  return isCard ? card : null;
}

const HTTP_STATUS: Record<PublishStatus, number> = {
  published: 200,
  taken: 409,
  changed: 409,
  busy: 409,
  closed: 503,
  key: 502,
};

const fail = (event: string, error: unknown): Response => {
  // eslint-disable-next-line no-console -- stdout is the only log sink a Vercel function has
  console.error(
    JSON.stringify({ event, error: error instanceof Error ? error.message : "unknown" }),
  );
  return json({ status: "error" }, 502);
};

/** Saves a draft. */
export const PUT: APIRoute = async ({ request }) => {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const parsed = draft.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ status: "invalid" }, 400);
  try {
    await saveDraft(parsed.data);
    return json({ status: "saved" });
  } catch (error) {
    return fail("article.draft_failed", error);
  }
};

/** Publishes an article, or an article's new version. */
export const POST: APIRoute = async ({ request }) => {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const parsed = publication.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ status: "invalid" }, 400);
  const { id, article, content, card, markUpdated } = parsed.data;

  const address = slug.safeParse(article ?? content.slug);
  const now = new Date();
  const frontmatter = articleSchema.safeParse({
    title: content.title.trim(),
    description: content.description.trim(),
    category: content.category.trim(),
    tags: content.tags,
    featured: content.featured,
    publishedAt: content.publishedAt ?? now,
    updatedAt: markUpdated ? now : (content.updatedAt ?? undefined),
  });
  const image = readCard(card);
  if (!address.success || !frontmatter.success || !image || content.body.trim() === "") {
    return json({ status: "invalid" }, 400);
  }

  try {
    const status = await publishArticle({
      slug: address.data,
      article: { frontmatter: frontmatter.data, body: content.body },
      card: image,
      version: article === null ? null : content.version,
    });
    /* Published is published: a draft that outlives it is untidy, not a failure to report. */
    if (status === "published") await deleteDraft(id).catch(() => false);
    return json({ status, slug: address.data }, HTTP_STATUS[status]);
  } catch (error) {
    return fail("article.publish_failed", error);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const parsed = z.object({ id: z.uuid() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Which draft?" }, 400);
  const isRemoved = await deleteDraft(parsed.data.id);
  return isRemoved ? json({ ok: true }) : json({ error: "No draft with that id." }, 404);
};
