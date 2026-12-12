import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";

import { z } from "zod";

/**
 * The pure half of the newsletter: address validation and the confirmation
 * token. No `astro:*` imports, so it is testable on its own; the secret and
 * the clock are passed in.
 */

/** Lower-cased so one person is one contact and one rate-limit key. */
export const subscriberEmail = z.string().trim().toLowerCase().max(254).pipe(z.email());

/** How long a confirmation link works. Named in the "expired" message too. */
export const TOKEN_LIFETIME_MS = 2 * 24 * 60 * 60 * 1000;

const IV_BYTES = 12;
const TAG_BYTES = 16;

/*
 * The site's one secret, BETTER_AUTH_SECRET, also signs sessions. Deriving a
 * key per purpose keeps a newsletter token from ever being a valid input to
 * anything Better Auth checks, and the reverse.
 */
const keyFor = (secret: string, purpose: string): Buffer =>
  Buffer.from(hkdfSync("sha256", secret, "", `dawit.dev ${purpose} v1`, 32));

/**
 * A pseudonym for a rate-limit key: stable for one secret, and not reversible
 * with a dictionary of addresses by someone who can read the table.
 */
export const pseudonym = (secret: string, value: string): string =>
  createHmac("sha256", keyFor(secret, "rate limit")).update(value).digest("base64url");

/**
 * Seals the address into the link. Encrypted, not only signed: the token
 * travels in a URL, URLs land in logs, and an address in a log is PII. AES-GCM
 * authenticates as it encrypts, so a forged or edited token fails to open.
 */
export function sealToken(
  email: string,
  options: { secret: string; now: number; lifetimeMs?: number },
): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", keyFor(options.secret, "newsletter"), iv);
  const payload = JSON.stringify({
    email,
    expiresAt: options.now + (options.lifetimeMs ?? TOKEN_LIFETIME_MS),
  });
  const sealed = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString("base64url");
}

const sealedPayload = z.object({ email: subscriberEmail, expiresAt: z.number() });

/** The address a token was sealed for, or null when it is forged, edited or expired. */
export function openToken(token: string, options: { secret: string; now: number }): string | null {
  const bytes = Buffer.from(token, "base64url");
  if (bytes.length <= IV_BYTES + TAG_BYTES) return null;

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      keyFor(options.secret, "newsletter"),
      bytes.subarray(0, IV_BYTES),
    );
    decipher.setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    const plain = Buffer.concat([
      decipher.update(bytes.subarray(IV_BYTES + TAG_BYTES)),
      decipher.final(),
    ]).toString("utf8");
    const parsed = sealedPayload.safeParse(JSON.parse(plain));
    if (!parsed.success || parsed.data.expiresAt <= options.now) return null;
    return parsed.data.email;
  } catch {
    return null;
  }
}
