import rss from "@astrojs/rss";
import type { APIRoute } from "astro";

import { articleHref, publishedArticles } from "../lib/articles";
import { site } from "../site";

export const GET: APIRoute = async (context) => {
  const articles = await publishedArticles();
  return rss({
    title: site.title,
    description: site.description,
    // context.site comes from the `site` config value and is required here.
    site: context.site ?? site.url,
    items: articles.map((article) => ({
      title: article.data.title,
      description: article.data.description,
      pubDate: article.data.publishedAt,
      link: articleHref(article),
      categories: [article.data.category, ...article.data.tags],
    })),
    customData: `<language>${site.locale}</language>`,
  });
};
