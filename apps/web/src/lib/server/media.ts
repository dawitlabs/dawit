import { AwsClient } from "aws4fetch";
import {
  R2_ACCESS_KEY_ID,
  R2_ACCOUNT_ID,
  R2_BUCKET,
  R2_PUBLIC_URL,
  R2_SECRET_ACCESS_KEY,
} from "astro:env/server";

/**
 * Media for notes, on Cloudflare R2.
 *
 * R2 speaks the S3 API, so this is a signed PUT and nothing more. aws4fetch
 * signs it: the alternative is the AWS SDK, which is tens of megabytes for
 * one request, or hand-written SigV4, which is security-critical code with
 * no reason to exist.
 *
 * Storage is optional. With no credentials the studio still composes and
 * publishes; only the upload says it is not configured, which is the honest
 * answer and not an exception thrown at the person writing a note.
 */
export const MAX_BYTES = 10 * 1024 * 1024;

/** What the schema can render, so nothing else is worth storing. */
export const ALLOWED = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
  ["image/gif", "gif"],
  ["video/mp4", "mp4"],
  ["video/webm", "webm"],
]);

export const isStorageConfigured = Boolean(
  R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET && R2_PUBLIC_URL,
);

export type StoredMedia = { url: string; type: string; bytes: number };

export type StoreFailure = {
  ok: false;
  reason: "unconfigured" | "type" | "size" | "upstream";
  detail: string;
};

export type StoreResult = { ok: true; media: StoredMedia } | StoreFailure;

/**
 * A name that cannot collide and cannot carry anything from the upload.
 *
 * The original filename is discarded rather than sanitized: it is attacker
 * controlled in shape if not in origin, it leaks whatever the file was called
 * on disk, and nothing downstream needs it.
 */
function objectKey(extension: string): string {
  const now = new Date();
  const month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return `notes/${month}/${crypto.randomUUID()}.${extension}`;
}

export async function storeMedia(file: File): Promise<StoreResult> {
  /*
   * The file is judged before the configuration is, because what is wrong
   * with the file is true either way and is the more useful thing to say. It
   * also means these two rules can be tested without credentials.
   */
  const extension = ALLOWED.get(file.type);
  if (extension === undefined) {
    return {
      ok: false,
      reason: "type",
      detail: `${file.type || "That file"} is not allowed here.`,
    };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, reason: "size", detail: `Larger than ${MAX_BYTES / 1024 / 1024} MB.` };
  }
  if (!isStorageConfigured) {
    return { ok: false, reason: "unconfigured", detail: "No media storage is configured." };
  }

  const key = objectKey(extension);
  const client = new AwsClient({
    accessKeyId: R2_ACCESS_KEY_ID as string,
    secretAccessKey: R2_SECRET_ACCESS_KEY as string,
    service: "s3",
    region: "auto",
  });

  const endpoint = `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}/${key}`;
  const response = await client.fetch(endpoint, {
    method: "PUT",
    body: await file.arrayBuffer(),
    headers: {
      "content-type": file.type,
      /* A year: the key holds a UUID, so an object is never replaced. */
      "cache-control": "public, max-age=31536000, immutable",
    },
  });

  if (!response.ok) {
    /* The body can carry bucket names and request ids; the status is enough. */
    return { ok: false, reason: "upstream", detail: `Storage refused it (${response.status}).` };
  }

  return {
    ok: true,
    media: {
      url: `${String(R2_PUBLIC_URL).replace(/\/$/, "")}/${key}`,
      type: file.type,
      bytes: file.size,
    },
  };
}
