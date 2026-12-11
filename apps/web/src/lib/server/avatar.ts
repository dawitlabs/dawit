/**
 * The hosts a reader's avatar may be loaded from: the two sign-in providers.
 *
 * Better Auth stores any string a user sends as `image`, on sign-up or
 * update, and the site renders likers' avatars to every visitor. Without this,
 * one account could point its avatar at its own server and log the address of
 * everyone who opens an article.
 */
const AVATAR_HOSTS = new Set(["avatars.githubusercontent.com", "lh3.googleusercontent.com"]);

export function trustedAvatar(image: string | null): string | null {
  if (image === null) return null;
  try {
    const url = new URL(image);
    return url.protocol === "https:" && AVATAR_HOSTS.has(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}
