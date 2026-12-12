import type { APIRoute } from "astro";

import type { NewsletterStatus } from "../../../lib/newsletter";
import { requestSubscription } from "../../../lib/server/newsletter";

export const prerender = false;

const HTTP_STATUS: Record<NewsletterStatus, number> = {
  sent: 200,
  invalid: 400,
  limited: 429,
  closed: 503,
  error: 502,
  confirmed: 200,
  expired: 410,
};

/**
 * Takes a signup from the box at the end of an article.
 *
 * The form posts here with or without JavaScript. The island asks for JSON
 * and shows the answer in place; a plain form post is sent on to a page that
 * says the same thing, with a 303 so a reload does not post again.
 */
export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  const form = await request.formData().catch(() => null);
  const status = await requestSubscription({
    email: form?.get("email"),
    trap: form?.get("website"),
    ip: clientAddress ?? "",
  });

  if (request.headers.get("accept")?.includes("application/json")) {
    return Response.json({ status }, { status: HTTP_STATUS[status] });
  }
  return redirect(`/newsletter/${status}/`, 303);
};
