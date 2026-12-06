import type { APIRoute } from "astro";

import { articleHref, publishedArticles } from "../lib/articles";
import { site } from "../site";

/**
 * Written here rather than pulled from `@astrojs/sitemap`: the site has four
 * static routes and a page per article, which is a `map` rather than a
 * dependency on the public rendering path.
 */
export const GET: APIRoute = async () => {
  const articles = await publishedArticles();

  const entries = [
    { path: "/", lastmod: articles[0]?.data.publishedAt },
    { path: "/writing/", lastmod: articles[0]?.data.publishedAt },
    { path: "/about/", lastmod: undefined },
    ...articles.map((article) => ({
      path: articleHref(article),
      lastmod: article.data.updatedAt ?? article.data.publishedAt,
    })),
  ];

  const urls = entries
    .map(({ path, lastmod }) => {
      const loc = new URL(path, site.url).href;
      const stamp = lastmod ? `\n    <lastmod>${lastmod.toISOString()}</lastmod>` : "";
      return `  <url>\n    <loc>${loc}</loc>${stamp}\n  </url>`;
    })
    .join("\n");

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8" } });
};
