import type { APIRoute } from "astro";
import { eq } from "drizzle-orm";

import { getDatabase } from "../../lib/server/db";
import { user } from "../../lib/server/db/schema";
import { getViewer } from "../../lib/server/participation";

export const prerender = false;

/**
 * The reader's own notification setting.
 *
 * A plain form post with a redirect back, rather than a fetch: this is the one
 * control on the account page whose whole purpose is to stop email arriving,
 * and it should not depend on JavaScript having loaded. The id comes from the
 * session, so there is no way to spell a request that changes somebody else's
 * preferences.
 */
export const POST: APIRoute = async ({ request }) => {
  const viewer = await getViewer(request);
  if (viewer.state === "anonymous") {
    return new Response(null, { status: 303, headers: { location: "/account/" } });
  }

  const db = getDatabase();
  if (!db) return new Response(null, { status: 303, headers: { location: "/account/" } });

  const form = await request.formData().catch(() => null);

  /*
   * An unchecked checkbox sends nothing at all, so its absence is the off
   * state. Reading it as "no value, leave unchanged" would make the box
   * impossible to untick, which is the direction that matters here.
   */
  const notifyOnReply = form?.get("notifyOnReply") === "on";

  await db.update(user).set({ notifyOnReply }).where(eq(user.id, viewer.user.id));

  return new Response(null, { status: 303, headers: { location: "/account/#notifications" } });
};
