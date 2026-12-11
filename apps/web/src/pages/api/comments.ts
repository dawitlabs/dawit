import type { APIRoute } from "astro";
import { z } from "zod";

import {
  commentArticle,
  createComment,
  deleteOwnComment,
  editOwnComment,
  listComments,
} from "../../lib/server/comments";
import { notifyReply } from "../../lib/server/notifications";
import { authorizeWrite, getViewer } from "../../lib/server/participation";

export const prerender = false;

const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

/*
 * Validated at the boundary and nowhere else. Everything below this line can
 * assume a slug is a slug, which is the only way that assumption is ever
 * true.
 */
const slug = z
  .string()
  .min(1)
  .max(120)
  // Matches the shape a content collection id actually has. A slug is used to
  // key a row and to look up an article, so anything outside this set has no
  // legitimate form it could take.
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "not a slug");

const createBody = z.object({
  articleSlug: slug,
  /* Whitespace alone passes min(1) and then fails the table's check as a 500. */
  body: z.string().max(4000).regex(/\S/, "empty"),
  parentId: z.uuid().nullish(),
  idempotencyKey: z.string().min(8).max(100).nullish(),
});

const editBody = z.object({ id: z.uuid(), body: z.string().max(4000).regex(/\S/, "empty") });

const deleteBody = z.object({ id: z.uuid() });

export const GET: APIRoute = async ({ request, url }) => {
  const parsed = slug.safeParse(url.searchParams.get("article"));
  if (!parsed.success) return json({ error: "Unknown article." }, 400);

  /*
   * The thread is public: anyone can read it, and only writing needs an
   * account. The viewer is still resolved, to mark which comments are theirs.
   */
  const viewer = await getViewer(request);
  const viewerId = viewer.state === "signed-in" ? viewer.user.id : null;
  const comments = await listComments(parsed.data, viewerId);

  return json(
    { comments, total: comments.length },
    200,
    /*
     * Never shared. The response embeds whether each comment belongs to the
     * reader, so a cache that served one reader's copy to another would tell
     * them they wrote somebody else's comment and offer them a delete.
     */
    { "cache-control": "private, no-store" },
  );
};

export const POST: APIRoute = async ({ request }) => {
  const parsed = createBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "That comment could not be read." }, 400);

  const gate = await authorizeWrite(request, {
    articleSlug: parsed.data.articleSlug,
    checkRateLimit: true,
  });
  if (!gate.allowed) {
    const headers =
      gate.denial.reason === "rate-limited"
        ? { "retry-after": String(gate.denial.retryAfterSeconds) }
        : {};
    return json(
      { error: gate.denial.message, reason: gate.denial.reason },
      gate.denial.status,
      headers,
    );
  }

  const result = await createComment({
    articleSlug: parsed.data.articleSlug,
    // From the session, never from the body. A body that names its own author
    // is naming somebody else.
    authorId: gate.user.id,
    body: parsed.data.body,
    parentId: parsed.data.parentId ?? null,
    idempotencyKey: parsed.data.idempotencyKey ?? null,
  });

  if (!result.ok) {
    const status = result.error === "too-deep" ? 422 : 400;
    const message =
      result.error === "too-deep"
        ? "Replies only go three deep. Reply to the comment above it instead."
        : "That comment could not be saved.";
    return json({ error: message, reason: result.error }, status);
  }

  /*
   * Awaited, not fired and forgotten. A serverless function stops executing
   * when the response is returned, so a promise left running here is a
   * notification that sometimes sends and sometimes does not, depending on how
   * fast the platform reclaims the instance. `notifyReply` never throws, so
   * this cannot turn a stored comment into an error the reader sees.
   */
  if (parsed.data.parentId) {
    await notifyReply({
      parentId: parsed.data.parentId,
      replierId: gate.user.id,
      articleSlug: parsed.data.articleSlug,
    });
  }

  return json({ comment: result.comment }, 201);
};

export const PATCH: APIRoute = async ({ request }) => {
  const parsed = editBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "That comment could not be read." }, 400);

  // The gate needs the article, and an edit names only the comment.
  const articleSlug = await commentArticle(parsed.data.id);
  if (!articleSlug) return json({ error: "Not found." }, 404);

  /* Not rate limited: the limit counts new comments, and fixing one adds nothing. */
  const gate = await authorizeWrite(request, { articleSlug, checkRateLimit: false });
  if (!gate.allowed) {
    const headers =
      gate.denial.reason === "rate-limited"
        ? { "retry-after": String(gate.denial.retryAfterSeconds) }
        : {};
    return json(
      { error: gate.denial.message, reason: gate.denial.reason },
      gate.denial.status,
      headers,
    );
  }

  // Ownership is proven by the update itself, as with DELETE below.
  const updated = await editOwnComment({
    id: parsed.data.id,
    authorId: gate.user.id,
    body: parsed.data.body,
  });
  return updated ? json({ comment: updated }) : json({ error: "Not found." }, 404);
};

export const DELETE: APIRoute = async ({ request }) => {
  const parsed = deleteBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Unknown comment." }, 400);

  const viewer = await getViewer(request);
  if (viewer.state === "anonymous") {
    return json({ error: "Sign in first.", reason: "anonymous" }, 401);
  }

  /*
   * Ownership is proven by the delete itself: the author id goes into the
   * WHERE clause. No row matched means it was not this reader's comment or it
   * was already gone, and 404 is the right answer to both. Saying which would
   * confirm that a given comment id exists.
   */
  const removed = await deleteOwnComment(parsed.data.id, viewer.user.id);
  return removed ? json({ deleted: true }) : json({ error: "Not found." }, 404);
};
