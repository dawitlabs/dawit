import type { APIRoute } from "astro";
import { z } from "zod";

import { authorizeWrite, getViewer } from "../../lib/server/participation";
import {
  getLikers,
  getReactionState,
  isReactionKind,
  setReaction,
} from "../../lib/server/reactions";
import { getViewCount } from "../../lib/server/analytics";
import { REACTION_KINDS } from "../../lib/server/db/schema";

export const prerender = false;

const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

const slug = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "not a slug");

const setBody = z.object({
  articleSlug: slug,
  kind: z.enum(REACTION_KINDS),
  active: z.boolean(),
});

export const GET: APIRoute = async ({ request, url }) => {
  const parsed = slug.safeParse(url.searchParams.get("article"));
  if (!parsed.success) return json({ error: "Unknown article." }, 400);

  const viewer = await getViewer(request);
  const viewerId = viewer.state === "signed-in" ? viewer.user.id : null;

  /*
   * The card's whole footer in one round trip: the counts, this reader's own
   * state, who else liked it, and how many have read it. Four requests per
   * card would be four round trips on a feed that can hold hundreds.
   */
  const [state, likes, views] = await Promise.all([
    getReactionState(parsed.data, viewerId),
    getLikers(parsed.data),
    getViewCount(parsed.data),
  ]);

  return json({ ...state, likers: likes.likers, likeTotal: likes.total, views }, 200, {
    // Carries which reactions are this reader's own, so it is theirs alone.
    "cache-control": "private, no-store",
  });
};

export const POST: APIRoute = async ({ request }) => {
  const parsed = setBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isReactionKind(parsed.data?.kind)) {
    return json({ error: "That reaction could not be read." }, 400);
  }

  /*
   * No rate limit. The unique index already caps a reader at one row per
   * article per kind, so the worst a loop achieves is rewriting its own single
   * row, and counting recent writes would cost a query to prevent nothing.
   */
  const gate = await authorizeWrite(request, { articleSlug: parsed.data.articleSlug });
  if (!gate.allowed) {
    return json({ error: gate.denial.message, reason: gate.denial.reason }, gate.denial.status);
  }

  return json(
    await setReaction({
      articleSlug: parsed.data.articleSlug,
      userId: gate.user.id,
      kind: parsed.data.kind,
      active: parsed.data.active,
    }),
  );
};
