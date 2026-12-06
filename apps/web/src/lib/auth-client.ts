import { createAuthClient } from "better-auth/client";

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

/**
 * Who the reader is, or null.
 *
 * Returns null on a failed request as well as on no session. The caller is a
 * comment box: being unable to tell is the same as not being signed in, and
 * throwing here would take the readable part of the page down with it.
 */
export async function loadSession(): Promise<SessionUser | null> {
  const { data } = await authClient.getSession();
  if (!data?.user) return null;
  return {
    id: data.user.id,
    name: data.user.name,
    email: data.user.email,
    image: data.user.image ?? null,
    emailVerified: data.user.emailVerified,
  };
}
