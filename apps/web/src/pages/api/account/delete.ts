import type { APIRoute } from "astro";

import { DELETE_CONFIRMATION, deleteAccount, isFreshSession } from "../../../lib/server/account";
import { getDatabase } from "../../../lib/server/db";
import { readCappedText } from "../../../lib/server/http";
import { reportError } from "../../../lib/server/observability/errors";
import { log } from "../../../lib/server/observability/log";
import { getViewer } from "../../../lib/server/participation";
import { consumeQuota, QUOTAS } from "../../../lib/server/rate-limit";

export const prerender = false;

const to = (location: string, headers: [string, string][] = []): Response =>
  new Response(null, { status: 303, headers: [["location", location], ...headers] });

/*
 * Every name the session cookies can carry. Better Auth prefixes them with
 * `__Secure-` on HTTPS, and the cookie cache is a second cookie; clearing all
 * of them signs this browser out at once, rather than leaving a cached
 * session that looks signed in for up to five minutes. Sessions on other
 * devices are already gone with the user row.
 */
const COOKIES = ["blog.session_token", "blog.session_data", "blog.dont_remember"];
const clearCookies = (): [string, string][] =>
  COOKIES.flatMap((name) => [
    ["set-cookie", `${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`],
    ["set-cookie", `__Secure-${name}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`],
  ]);

/**
 * `POST /api/account/delete`: a form post from the account page, so it works
 * with JavaScript off. Requires the typed confirmation phrase and a sign-in
 * from the last half hour.
 */
export const POST: APIRoute = async ({ request }) => {
  const viewer = await getViewer(request);
  if (viewer.state === "anonymous") return to("/account/");

  const db = getDatabase();
  if (!db) return to("/account/");

  const quota = await consumeQuota(db, QUOTAS.accountDeletion, viewer.user.id);
  if (!quota.allowed) return to("/account/?delete=later#delete");

  const read = await readCappedText(request, 1024);
  if (!read.ok) return new Response(null, { status: 413 });

  const typed = (new URLSearchParams(read.text).get("confirm") ?? "").trim().toLowerCase();
  if (typed !== DELETE_CONFIRMATION) return to("/account/?delete=confirm#delete");

  if (!isFreshSession(viewer.signedInAt)) return to("/account/?delete=reauth#delete");

  try {
    const result = await deleteAccount(db, viewer.user.id);
    log("info", "account.deleted", { tombstoned: result.tombstoned, deleted: result.deleted });
  } catch (error) {
    reportError(error, { event: "account.delete_failed" });
    return to("/account/?delete=failed#delete");
  }

  return to("/account/?deleted=1", clearCookies());
};
