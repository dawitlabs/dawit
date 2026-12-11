import type { APIRoute } from "astro";
import { z } from "zod";

import { setCommentLike } from "../../lib/server/comments";
import { authorizeWrite } from "../../lib/server/participation";

export const prerender = false;

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const setBody = z.object({
  articleSlug: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "not a slug"),
  commentId: z.uuid(),
  active: z.boolean(),
});

export const POST: APIRoute = async ({ request }) => {
  const parsed = setBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "That like could not be read." }, 400);

  /*
   * No rate limit, for the reason the article reactions have none: the
   * primary key caps a reader at one row per comment, so a loop can only
   * rewrite its own single like.
   */
  const gate = await authorizeWrite(request, { articleSlug: parsed.data.articleSlug });
  if (!gate.allowed) {
    return json({ error: gate.denial.message, reason: gate.denial.reason }, gate.denial.status);
  }

  const state = await setCommentLike({
    commentId: parsed.data.commentId,
    articleSlug: parsed.data.articleSlug,
    userId: gate.user.id,
    active: parsed.data.active,
  });
  return state ? json(state) : json({ error: "Not found." }, 404);
};
