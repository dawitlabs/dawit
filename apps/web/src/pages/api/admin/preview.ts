import type { APIRoute } from "astro";
import { z } from "zod";

import { renderArticleBody, renderNoteBody } from "../../../lib/server/note-markup";
import { requireAdminApi } from "../../../lib/server/studio";

export const prerender = false;

/**
 * What a note will look like, rendered by the same pipeline that will store
 * it.
 *
 * A preview built a second way is a guess: it would diverge the first time
 * the sanitizer dropped something the preview had happily shown. One code
 * path means the preview is wrong only when the real thing is wrong too.
 */
export const POST: APIRoute = async ({ request }) => {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const parsed = z
    .object({ body: z.string().max(200_000), kind: z.enum(["note", "article"]).default("note") })
    .safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return new Response(JSON.stringify({ error: "Nothing to preview." }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const render = parsed.data.kind === "article" ? renderArticleBody : renderNoteBody;
  return new Response(JSON.stringify({ html: await render(parsed.data.body) }), {
    headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  });
};
