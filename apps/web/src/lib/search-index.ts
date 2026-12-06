import { articleHref, publishedArticles } from "./articles";

/**
 * One searchable article, as served by `/search-index.json` and consumed by
 * the search dialog. Kept deliberately flat: the dialog fetches this once and
 * searches it in memory, so there is no query protocol to keep in step.
 */
export type SearchDocument = {
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly category: string;
  readonly tags: readonly string[];
  readonly publishedAt: string;
  /** The article body as plain prose, which is what makes the search useful. */
  readonly text: string;
};

/**
 * Markdown reduced to the words a reader would search for. Code blocks go
 * because matching a query against a shell transcript produces snippets that
 * tell nobody anything; link syntax keeps its text and drops its target.
 */
function toPlainText(markdown: string): string {
  return markdown
    .replaceAll(/```[\s\S]*?```/g, " ")
    .replaceAll(/~~~[\s\S]*?~~~/g, " ")
    .replaceAll(/`[^`\n]*`/g, " ")
    .replaceAll(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replaceAll(/\[([^\]]*)]\([^)]*\)/g, "$1")
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll(/^\s{0,3}#{1,6}\s+/gm, "")
    .replaceAll(/^\s{0,3}>\s?/gm, "")
    .replaceAll(/^\s{0,3}[-*+]\s+/gm, "")
    .replaceAll(/^\s{0,3}\|.*$/gm, " ")
    .replaceAll(/[*_~]/g, "")
    .replaceAll(/\s+/g, " ")
    .trim();
}

export async function buildSearchIndex(): Promise<SearchDocument[]> {
  const articles = await publishedArticles();
  return articles.map((article) => ({
    title: article.data.title,
    description: article.data.description,
    href: articleHref(article),
    category: article.data.category,
    tags: article.data.tags,
    publishedAt: article.data.publishedAt.toISOString(),
    text: toPlainText(article.body ?? ""),
  }));
}
