import type { APIRoute } from "astro";

import { confirmSubscription } from "../../../lib/server/newsletter";

export const prerender = false;

/** The link in the confirmation email. Whatever happens, the reader lands on a page saying so. */
export const GET: APIRoute = async ({ url, redirect }) => {
  const token = url.searchParams.get("token") ?? "";
  const status = token === "" ? "expired" : await confirmSubscription(token);
  return redirect(`/newsletter/${status}/`, 303);
};
