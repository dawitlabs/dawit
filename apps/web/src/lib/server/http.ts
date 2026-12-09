/**
 * Request and response helpers for the API boundary.
 *
 * Pure functions over the Fetch API types, so each rule here is unit tested
 * without a server.
 */

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });

/** Largest request body any API route accepts. A comment is at most 4000 characters. */
export const MAX_BODY_BYTES = 32 * 1024;

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isUnsafeMethod(method: string): boolean {
  return UNSAFE_METHODS.has(method.toUpperCase());
}

/**
 * Whether a state-changing request came from another site.
 *
 * Browsers send `Origin` on every POST, PUT, PATCH and DELETE, same-origin
 * included, so a mismatching or opaque (`null`) Origin is refused outright.
 * Where it is absent, `Sec-Fetch-Site` decides. A request carrying neither is
 * not from a browser, and a forged request needs a victim's browser to ride
 * on, so it is allowed through to the session and ownership checks that every
 * route performs regardless.
 *
 * This sits in front of Astro's `checkOrigin`, which only inspects form
 * content types, and SameSite=Lax cookies, which a cross-site POST does not
 * carry. Three independent layers, so no single misconfiguration opens a write.
 */
export function isCrossOriginWrite(request: Request, siteOrigin: string): boolean {
  if (!isUnsafeMethod(request.method)) return false;

  const origin = request.headers.get("origin");
  if (origin !== null) return origin !== siteOrigin;

  const fetchSite = request.headers.get("sec-fetch-site");
  return fetchSite !== null && fetchSite !== "same-origin" && fetchSite !== "none";
}

/** True when the declared length already exceeds the cap. */
export function isDeclaredTooLarge(request: Request, maxBytes = MAX_BODY_BYTES): boolean {
  const declared = Number(request.headers.get("content-length") ?? "0");
  return Number.isFinite(declared) && declared > maxBytes;
}

export type BodyResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: "too-large" | "malformed" };

/**
 * Reads at most `maxBytes` of the body, whatever `Content-Length` claimed.
 *
 * A chunked request has no declared length, so the cap is enforced on the
 * bytes actually read and the stream is cancelled the moment it is exceeded.
 */
export async function readCappedText(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<{ ok: true; text: string } | { ok: false; reason: "too-large" }> {
  if (isDeclaredTooLarge(request, maxBytes)) return { ok: false, reason: "too-large" };
  if (!request.body) return { ok: true, text: "" };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  for (;;) {
    // Sequential by nature: each read depends on the stream position the last one left.
    // oxlint-disable-next-line no-await-in-loop
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      // oxlint-disable-next-line no-await-in-loop -- leaves the loop immediately after
      await reader.cancel();
      return { ok: false, reason: "too-large" };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(bytes) };
}

export async function readJsonBody(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<BodyResult> {
  const read = await readCappedText(request, maxBytes);
  if (!read.ok) return read;
  try {
    return { ok: true, value: JSON.parse(read.text) as unknown };
  } catch {
    return { ok: false, reason: "malformed" };
  }
}

/** The response for a body that could not be read, in the API's shape. */
export function bodyError(reason: "too-large" | "malformed"): Response {
  return reason === "too-large"
    ? json({ error: "That request is too large.", reason }, 413)
    : json({ error: "That request could not be read.", reason }, 400);
}
