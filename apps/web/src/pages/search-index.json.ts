import type { APIRoute } from "astro";

import { buildSearchIndex } from "../lib/search-index";

/**
 * The whole corpus as one static file. At this size an index is a document
 * list: the dialog fetches it on first open, so nothing is downloaded by a
 * reader who never searches, and search then runs with no network at all.
 */
export const GET: APIRoute = async () => {
  const documents = await buildSearchIndex();
  return new Response(JSON.stringify(documents), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
};
