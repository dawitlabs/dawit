import type { APIRoute } from "astro";
import { z } from "zod";

import {
  countComments,
  createComment,
  deleteOwnComment,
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
  body: z.string().min(1).max(4000),
  parentId: z.uuid().nullish(),
  idempotencyKey: z.string().min(8).max(100).nullish(),
});

const deleteBody = z.object({ id: z.uuid() });

export const GET: APIRoute = async ({ request, url }) => {
  const parsed = slug.safeParse(url.searchParams.get("article"));
  if (!parsed.success) return json({ error: "Unknown article." }, 400);

  /*
   * The thread is for account holders; its size is for everyone.
   *
   * A signed-out reader gets the count and nothing else, so the page can say
   * how much conversation is there without reproducing it. The bodies are not
   * fetched at all rather than fetched and hidden, because markup withheld by
   * a component is markup that shipped: it is in the response, and View
   * Source is all it takes to read what the gate claimed to be holding back.
   */
  const viewer = await getViewer(request);

  if (viewer.state === "anonymous") {
    return json({ locked: true, total: await countComments(parsed.data) }, 200, {
      "cache-control": "private, no-store",
    });
  }

  const viewerId = viewer.user.id;
  const comments = await listComments(parsed.data, viewerId);

  return json(
    { locked: false, comments, total: comments.length },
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
      replierName: gate.user.name,
      replierId: gate.user.id,
      articleSlug: parsed.data.articleSlug,
    });
  }

  return json({ comment: result.comment }, 201);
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
