import { isAdmin } from "./admin";
import { getViewer } from "./participation";

/**
 * The gate every studio page and admin endpoint runs first.
 *
 * Two different answers on purpose. A reader who is not signed in is sent to
 * sign in, because the sign-in page is public anyway and a 404 would leave
 * the owner with no way in. A reader who *is* signed in and is not an admin
 * gets 404 rather than 403: a 403 confirms the page exists and that they are
 * simply not the owner, which is worth nothing to them and something to a
 * stranger mapping the site.
 *
 * Returns a Response to send, or null to carry on.
 */
export async function requireAdmin(request: Request, pathname: string): Promise<Response | null> {
  if (await isAdmin(request)) return null;

  const viewer = await getViewer(request);
  if (viewer.state !== "signed-in") {
    const next = encodeURIComponent(pathname);
    return new Response(null, {
      status: 302,
      headers: { location: `/account?next=${next}` },
    });
  }

  return new Response(null, { status: 404 });
}

/** The same gate for an endpoint, where a redirect would be meaningless. */
export async function requireAdminApi(request: Request): Promise<Response | null> {
  if (await isAdmin(request)) return null;
  return new Response(JSON.stringify({ error: "Not found." }), {
    status: 404,
    headers: { "content-type": "application/json" },
  });
}
