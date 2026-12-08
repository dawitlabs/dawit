import type { APIRoute } from "astro";
import { z } from "zod";

import { getDatabase } from "../../lib/server/db";
import { bodyError, json, readJsonBody } from "../../lib/server/http";
import { isModerator, moderateComment } from "../../lib/server/moderation";
import { log } from "../../lib/server/observability/log";
import { authorizeWrite } from "../../lib/server/participation";
import { QUOTAS } from "../../lib/server/rate-limit";

export const prerender = false;

const body = z.strictObject({
  commentId: z.uuid(),
  action: z.enum(["hide", "restore"]),
  reason: z.string().trim().max(500).nullish(),
});

/**
 * `POST /api/moderation`: hide or restore one comment. Owner only.
 *
 * A non-moderator gets the same 404 as a missing comment, so the route does
 * not confirm to a stranger that moderation exists or that an id is real.
 */
export const POST: APIRoute = async ({ request }) => {
  const read = await readJsonBody(request);
  if (!read.ok) return bodyError(read.reason);
  const parsed = body.safeParse(read.value);
  if (!parsed.success) return json({ error: "That request could not be read." }, 400);

  const gate = await authorizeWrite(request, { quota: QUOTAS.moderation });
  if (!gate.allowed) {
    return json({ error: gate.denial.message, reason: gate.denial.reason }, gate.denial.status);
  }
  if (!isModerator(gate.user.id)) {
    log("warn", "moderation.refused", { userId: gate.user.id });
    return json({ error: "Not found." }, 404);
  }

  const db = getDatabase();
  if (!db) return json({ error: "Not available." }, 503);

  const result = await moderateComment(db, {
    commentId: parsed.data.commentId,
    moderatorId: gate.user.id,
    action: parsed.data.action,
    reason: parsed.data.reason ?? null,
  });
  if (!result.ok) return json({ error: "Not found." }, 404);

  log("info", "moderation.applied", {
    action: parsed.data.action,
    commentId: parsed.data.commentId,
  });
  return json({ ok: true, status: parsed.data.action === "hide" ? "hidden" : "visible" });
};
