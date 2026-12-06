import type { APIRoute } from "astro";

import { getAuth } from "../../../lib/server/auth";

/*
 * The one route Better Auth needs: it owns every path under /api/auth, so
 * sign-in, the OAuth callback, sign-out, verification and password reset all
 * arrive here. Dynamic, because all of it depends on a request.
 */
export const prerender = false;

export const ALL: APIRoute = ({ request }) => {
  const auth = getAuth();

  /*
   * 503 rather than a crash. With no database or secret there is no auth to
   * hand the request to, and the reading path is unaffected either way, so
   * the honest answer is that this deployment does not offer accounts.
   */
  if (!auth) {
    return new Response(JSON.stringify({ error: "Accounts are not configured." }), {
      status: 503,
      headers: { "content-type": "application/json" },
    });
  }

  return auth.handler(request);
};
