import type { APIRoute } from "astro";

import { isIndexable, site } from "../site";

/**
 * A route rather than a file in `public/`, so the sitemap URL is the origin
 * this build was actually given and a preview deploy disallows itself.
 */
/**
 * Paths that are built and served but are not the publication.
 *
 * `/studio/` holds the rejected round 02B and 02C design prototypes. They are
 * kept as a record of what was tried, they render whole articles under their
 * own styling, and an indexed copy of an article under a prototype URL is a
 * duplicate of the real one competing with it.
 *
 * `/motion/` is the motion library lab: nine third-party animation libraries
 * running side by side so they can be judged before any of them ships. It is
 * a workbench, not a publication.
 *
 * `/glass/` is the same for the Liquid Glass components.
 */
const PRIVATE_PATHS = ["/studio/", "/motion/", "/glass/"];

export const GET: APIRoute = () => {
  const allow = [
    "User-agent: *",
    ...PRIVATE_PATHS.map((path) => `Disallow: ${path}`),
    "Allow: /",
    "",
    `Sitemap: ${new URL("/sitemap.xml", site.url).href}`,
    "",
  ].join("\n");

  const body = isIndexable ? allow : "User-agent: *\nDisallow: /\n";

  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
};
