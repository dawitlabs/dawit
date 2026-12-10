import type { APIRoute } from "astro";
import { z } from "zod";

import { setCommentStatus } from "../../../lib/server/comments";
import { requireAdminApi } from "../../../lib/server/studio";

export const prerender = false;

/** Hide or restore one comment. Nothing here deletes. */
export const POST: APIRoute = async ({ request }) => {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const parsed = z
    .object({ id: z.uuid(), status: z.enum(["visible", "hidden"]) })
    .safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return new Response(JSON.stringify({ error: "Which comment, and to what?" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const changed = await setCommentStatus(parsed.data.id, parsed.data.status);
  return new Response(JSON.stringify(changed ? { ok: true } : { error: "No such comment." }), {
    status: changed ? 200 : 404,
    headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  });
};
