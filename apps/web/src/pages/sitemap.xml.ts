import type { APIRoute } from "astro";

import { articleHref, publishedArticles, type Article } from "../lib/articles";
import { site } from "../site";

/**
 * Written here rather than pulled from `@astrojs/sitemap`: the site has four
 * static routes and a page per article, which is a `map` rather than a
 * dependency on the public rendering path.
 */
/**
 * Only the tag pages that are allowed to be indexed, on the same rule the
 * page itself applies: a tag holding one article adds nothing to the index
 * that the article's own result does not already carry. Listing a page here
 * that tells crawlers not to index it is a contradiction they are entitled
 * to report.
 */
function indexableTags(
  articles: readonly Article[],
): Array<{ path: string; lastmod: Date | undefined }> {
  const byTag = new Map<string, Article[]>();
  for (const article of articles) {
    for (const tag of article.data.tags) {
      byTag.set(tag, [...(byTag.get(tag) ?? []), article]);
    }
  }

  return [...byTag.entries()]
    .filter(([, tagged]) => tagged.length >= 2)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([tag, tagged]) => ({
      path: `/tags/${tag}/`,
      lastmod: tagged[0]?.data.updatedAt ?? tagged[0]?.data.publishedAt,
    }));
}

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
    ...indexableTags(articles),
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
