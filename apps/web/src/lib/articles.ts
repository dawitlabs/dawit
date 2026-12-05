import { getCollection, type CollectionEntry } from "astro:content";

export type Article = CollectionEntry<"articles">;

/**
 * Drafts are visible while developing and never in a production build, so an
 * unpublished article cannot leak through the static output.
 */
export async function publishedArticles(): Promise<Article[]> {
  const entries = await getCollection("articles", ({ data }) =>
    import.meta.env.DEV ? true : !data.draft,
  );
  return entries.toSorted((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

/**
 * Reading time is derived from the source text rather than written into
 * frontmatter, so it cannot drift away from the article it describes.
 * 200 words per minute is the conventional estimate for prose.
 */
export function readingMinutes(article: Article): number {
  const words = (article.body ?? "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function articleHref(article: Article): string {
  return `/writing/${article.id}/`;
}

/** Groups articles by publication year, newest year first. */
export function groupByYear(articles: readonly Article[]): Array<[number, Article[]]> {
  const byYear = new Map<number, Article[]>();
  for (const article of articles) {
    const year = article.data.publishedAt.getUTCFullYear();
    const bucket = byYear.get(year);
    if (bucket) bucket.push(article);
    else byYear.set(year, [article]);
  }
  return [...byYear.entries()].toSorted(([a], [b]) => b - a);
}
