import type { APIRoute } from "astro";

import { isIndexable, site } from "../site";

/**
 * A route rather than a file in `public/`, so the sitemap URL is the origin
 * this build was actually given and a preview deploy disallows itself.
 *
 * Nothing is disallowed on production: the design labs are not built into
 * it (see `labs()` in astro.config.ts), so there is no path to hide.
 */
export const GET: APIRoute = () => {
  const allow = [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${new URL("/sitemap.xml", site.url).href}`,
    "",
  ].join("\n");

  const body = isIndexable ? allow : "User-agent: *\nDisallow: /\n";

  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
};
