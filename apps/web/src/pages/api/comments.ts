import type { APIRoute } from "astro";
import { z } from "zod";

import {
  countComments,
  createComment,
  deleteOwnComment,
  listComments,
} from "../../lib/server/comments";
import { bodyError, json, readJsonBody } from "../../lib/server/http";
import { isModerator } from "../../lib/server/moderation";
import { notifyReply } from "../../lib/server/notifications";
import { log } from "../../lib/server/observability/log";
import { authorizeWrite, getViewer } from "../../lib/server/participation";
import { QUOTAS } from "../../lib/server/rate-limit";
import { articleSlug } from "../../lib/server/validation";

export const prerender = false;

const createBody = z.strictObject({
  articleSlug,
  body: z.string().min(1).max(4000),
  parentId: z.uuid().nullish(),
  idempotencyKey: z.string().min(8).max(100).nullish(),
});

const deleteBody = z.strictObject({ id: z.uuid() });

export const GET: APIRoute = async ({ request, url }) => {
  const parsed = articleSlug.safeParse(url.searchParams.get("article"));
  if (!parsed.success) return json({ error: "Unknown article." }, 400);

  /*
   * The thread is for account holders; its size is for everyone.
   *
   * A signed-out reader gets the count and nothing else. The bodies are not
   * fetched at all rather than fetched and hidden, because markup withheld by
   * a component is markup that shipped.
   */
  const viewer = await getViewer(request);

  if (viewer.state === "anonymous") {
    return json({ locked: true, total: await countComments(parsed.data) }, 200, {
      "cache-control": "private, no-store",
    });
  }

  const canModerate = isModerator(viewer.user.id);
  const comments = await listComments(parsed.data, viewer.user.id, { revealHidden: canModerate });

  return json(
    {
      locked: false,
      comments,
      total: comments.filter((entry) => entry.status === "visible").length,
      canModerate,
    },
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
  const body = await readJsonBody(request);
  if (!body.ok) return bodyError(body.reason);
  const parsed = createBody.safeParse(body.value);
  if (!parsed.success) return json({ error: "That comment could not be read." }, 400);

  const gate = await authorizeWrite(request, {
    articleSlug: parsed.data.articleSlug,
    quota: QUOTAS.comment,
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
   * Awaited, not fired and forgotten: a serverless function stops executing
   * when the response is returned. `notifyReply` never throws, so this cannot
   * turn a stored comment into an error the reader sees. Only a newly created
   * reply notifies; a replayed submission returns the existing comment and
   * must not mail anyone twice.
   */
  if (parsed.data.parentId && result.created) {
    const outcome = await notifyReply({
      parentId: parsed.data.parentId,
      replierName: gate.user.name,
      replierId: gate.user.id,
      articleSlug: parsed.data.articleSlug,
    });
    log("info", "comment.reply_notification", { outcome: outcome.status });
  }

  // 201 for a replay too: an idempotent retry gets the response the first attempt got.
  return json({ comment: result.comment }, 201);
};

export const DELETE: APIRoute = async ({ request }) => {
  const body = await readJsonBody(request);
  if (!body.ok) return bodyError(body.reason);
  const parsed = deleteBody.safeParse(body.value);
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
