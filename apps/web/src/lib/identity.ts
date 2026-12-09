/**
 * What a reader's name and picture may be before another reader sees them.
 *
 * Applied when Better Auth writes a user row (sign-up, OAuth profile, any
 * update), again when a comment is rendered, and again when the browser reads
 * its own session for the header, so a row written before this rule existed,
 * or by hand, is still filtered on every way out. Pure, so the server and the
 * client share it.
 */

/**
 * The avatar CDNs of the two sign-in providers, by exact hostname.
 *
 * Exact rather than a suffix: `*.googleusercontent.com` also serves files
 * anyone can upload. Anything else is dropped, which removes the tracking
 * pixel a reader could otherwise point every other reader's browser at. The
 * Content-Security-Policy `img-src` lists the same two hosts, so a value that
 * slipped past both checks still would not load.
 */
export const AVATAR_HOSTS = ["avatars.githubusercontent.com", "lh3.googleusercontent.com"] as const;

const MAX_AVATAR_URL = 2048;

export function safeAvatarUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_AVATAR_URL) return null;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "https:") return null;
  if (url.username || url.password || url.port) return null;
  if (!(AVATAR_HOSTS as readonly string[]).includes(url.hostname)) return null;
  return url.href;
}

/** Long enough for any real name in any script; short enough that it cannot be a paragraph. */
export const MAX_NAME_GRAPHEMES = 64;

/*
 * Removed from names: control characters, and the bidirectional overrides and
 * isolates that let "evil.com" render as "moc.live". Zero-width joiner and
 * non-joiner (U+200C, U+200D) are kept: Persian, Indic scripts and emoji
 * sequences need them to spell a name correctly.
 */
const CONTROL = /\p{Cc}/gu;
const BIDI_AND_INVISIBLE = /[​‎‏‪-‮⁠-⁤⁦-⁩﻿]/g;
const WHITESPACE = /\s+/gu;

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/**
 * A display name made safe to show, or null when nothing printable is left.
 *
 * Counts graphemes, not UTF-16 units, so a name in Devanagari or one with
 * emoji is not cut in the middle of a character, and no script is refused.
 */
export function normalizeDisplayName(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const cleaned = value
    .normalize("NFC")
    .replace(CONTROL, " ")
    .replace(BIDI_AND_INVISIBLE, "")
    .replace(WHITESPACE, " ")
    .trim();

  if (cleaned.length === 0) return null;

  const graphemes = [...segmenter.segment(cleaned)];
  if (graphemes.length <= MAX_NAME_GRAPHEMES) return cleaned;
  return graphemes
    .slice(0, MAX_NAME_GRAPHEMES)
    .map((part) => part.segment)
    .join("")
    .trim();
}

/** Used when a provider sends no usable name at all. */
export const FALLBACK_NAME = "Reader";
