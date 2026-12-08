import type { APIRoute } from "astro";
import { z } from "zod";

import { bodyError, json, readCappedText } from "../../lib/server/http";
import { listRead, listSaved, markRead, setSaved } from "../../lib/server/library";
import { authorizeWrite, getViewer } from "../../lib/server/participation";
import { QUOTAS } from "../../lib/server/rate-limit";
import { articleSlug } from "../../lib/server/validation";

export const prerender = false;

const payload = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("save"), article: articleSlug, saved: z.boolean() }),
  z.strictObject({ action: z.literal("read"), article: articleSlug }),
]);

/**
 * One reader's own lists.
 *
 * There is no parameter for whose library to read: it is always the session's.
 * A `userId` in the query string would be an invitation to ask for somebody
 * else's reading history, which is exactly the kind of ownership check that
 * only holds if the identity is never accepted from the client.
 */
export const GET: APIRoute = async ({ request }) => {
  const viewer = await getViewer(request);
  if (viewer.state === "anonymous") {
    return json({ error: "Sign in to see your library." }, 401);
  }

  const [saved, read] = await Promise.all([listSaved(viewer.user.id), listRead(viewer.user.id)]);

  return json({ saved, read }, 200, { "cache-control": "private, no-store" });
};

/**
 * Reads the body as JSON or as a form submission.
 *
 * The article page sends JSON from a fetch; the account page sends a real
 * form, so that removing a saved article works with JavaScript off. Returning
 * a redirect for the form case is what makes that true: a JSON body would land
 * the reader on a page of braces.
 */
async function readBody(
  request: Request,
): Promise<
  { ok: true; data: unknown; isForm: boolean } | { ok: false; reason: "too-large" | "malformed" }
> {
  const type = request.headers.get("content-type") ?? "";
  const read = await readCappedText(request);
  if (!read.ok) return read;

  if (type.includes("application/json")) {
    try {
      return { ok: true, data: JSON.parse(read.text) as unknown, isForm: false };
    } catch {
      return { ok: false, reason: "malformed" };
    }
  }

  const form = new URLSearchParams(read.text);
  return {
    ok: true,
    data: {
      action: form.get("action"),
      article: form.get("article"),
      ...(form.get("action") === "save" ? { saved: form.get("saved") === "true" } : {}),
    },
    isForm: true,
  };
}

export const POST: APIRoute = async ({ request }) => {
  const body = await readBody(request);
  if (!body.ok) return bodyError(body.reason);
  const { data, isForm } = body;
  const parsed = payload.safeParse(data);
  if (!parsed.success) return json({ error: "Bad request." }, 400);

  /*
   * `requireVerified: false`: both of these are private to the reader, so the
   * confirmation step that guards public writing would gate a bookmark behind
   * an inbox round trip. The article check and the sign-in check still apply.
   */
  const gate = await authorizeWrite(request, {
    articleSlug: parsed.data.article,
    requireVerified: false,
    quota: QUOTAS.library,
  });

  if (!gate.allowed) {
    return json({ error: gate.denial.message, reason: gate.denial.reason }, gate.denial.status);
  }

  if (parsed.data.action === "read") {
    await markRead(gate.user.id, parsed.data.article);
    return json({ read: true });
  }

  const saved = await setSaved({
    userId: gate.user.id,
    articleSlug: parsed.data.article,
    saved: parsed.data.saved,
  });

  /*
   * 303 rather than 302: the follow-up must be a GET. A 302 lets the browser
   * repeat the POST on the new URL, which would re-run the write.
   */
  if (isForm) return new Response(null, { status: 303, headers: { location: "/account/#saved" } });

  return json({ saved });
};
