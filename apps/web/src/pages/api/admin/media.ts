import type { APIRoute } from "astro";

import { MAX_BYTES, storeMedia } from "../../../lib/server/media";
import { requireAdminApi } from "../../../lib/server/studio";

export const prerender = false;

/**
 * Upload for the composer.
 *
 * The size is checked twice on purpose: once from the declared length before
 * the body is read, so an oversized upload is refused without being buffered,
 * and once against the real file, because the header is the client's claim.
 */
export const POST: APIRoute = async ({ request }) => {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES * 1.1) {
    return Response.json({ error: "That file is too large." }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "No file was sent." }, { status: 400 });
  }

  const result = await storeMedia(file);
  if (!result.ok) {
    const status = result.reason === "unconfigured" ? 501 : result.reason === "size" ? 413 : 400;
    return Response.json({ error: result.detail }, { status });
  }

  return Response.json(result.media, { status: 201 });
};
