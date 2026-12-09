import type { APIRoute } from "astro";
import { eq } from "drizzle-orm";

import { getDatabase } from "../../lib/server/db";
import { user } from "../../lib/server/db/schema";
import { readCappedText } from "../../lib/server/http";
import { hasMail } from "../../lib/server/mail";
import { authorizeWrite } from "../../lib/server/participation";
import { QUOTAS } from "../../lib/server/rate-limit";

export const prerender = false;

const back = (fragment = "notifications"): Response =>
  new Response(null, { status: 303, headers: { location: `/account/#${fragment}` } });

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
  const gate = await authorizeWrite(request, {
    requireVerified: false,
    quota: QUOTAS.preferences,
  });
  if (!gate.allowed) return new Response(null, { status: 303, headers: { location: "/account/" } });

  // With no mail there is no setting to change; the control is not rendered either.
  if (!hasMail) return back();

  const db = getDatabase();
  if (!db) return back();

  const read = await readCappedText(request, 1024);
  if (!read.ok) return new Response(null, { status: 413 });

  /*
   * An unchecked checkbox sends nothing at all, so its absence is the off
   * state. Reading it as "no value, leave unchanged" would make the box
   * impossible to untick, which is the direction that matters here.
   */
  const notifyOnReply = new URLSearchParams(read.text).get("notifyOnReply") === "on";

  await db.update(user).set({ notifyOnReply }).where(eq(user.id, gate.user.id));

  return back();
};
