import { createAuthClient } from "better-auth/client";

import { safeAvatarUrl } from "./identity";

/**
 * The browser half of auth.
 *
 * No `baseURL`: the client defaults to the origin it was served from, which is
 * the only origin that can hold the session cookie, so hardcoding one here
 * would be a second source of truth that only ever disagrees.
 */
export const authClient = createAuthClient();

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  emailVerified: boolean;
};

let pending: Promise<SessionUser | null> | null = null;

/**
 * Who the reader is, or null.
 *
 * Returns null on a failed request as well as on no session. The caller is a
 * comment box: being unable to tell is the same as not being signed in, and
 * throwing here would take the readable part of the page down with it.
 */
export function loadSession(): Promise<SessionUser | null> {
  /*
   * One request per page, shared. The header, the phone tab bar and the
   * comments each ask, and three independent calls meant three serverless
   * invocations per article view and a faster route into the auth rate
   * limit. Signing in or out reloads the page, so this cannot go stale.
   * A rejected request is released so a later caller can try again.
   */
  pending ??= fetchSession().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}

async function fetchSession(): Promise<SessionUser | null> {
  const { data } = await authClient.getSession();
  if (!data?.user) return null;
  return {
    id: data.user.id,
    name: data.user.name,
    email: data.user.email,
    // Filtered here as well as on write: a row written before R01 could hold any URL.
    image: safeAvatarUrl(data.user.image),
    emailVerified: data.user.emailVerified,
  };
}
