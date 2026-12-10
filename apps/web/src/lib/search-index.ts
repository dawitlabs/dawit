import { personaById } from "../data/personas";
import { articleHref, publishedArticles } from "./articles";
import { feedEntries } from "./feed";

/**
 * One searchable post, as served by `/search-index.json` and consumed by the
 * search palette. Kept deliberately flat: the palette fetches this once and
 * searches it in memory, so there is no query protocol to keep in step.
 *
 * Notes are in here as well as articles. The feed treats them as equals, and
 * a search that could only find half the site would be the odd one out.
 */
export type SearchDocument = {
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly category: string;
  readonly tags: readonly string[];
  readonly publishedAt: string;
  /** The body as plain prose, which is what makes the search useful. */
  readonly text: string;
  /** Drives the result's accent and its chip. */
  readonly kind: "article" | "note";
  /** The avatar shown beside the result. */
  readonly avatar: string;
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

/**
 * A note has no title, so its first line stands in for one. That is the line
 * it would have been given had it needed a headline, and it is what a reader
 * scanning results recognises it by.
 */
function firstLineOf(text: string, limit: number): string {
  const line = text.split("\n").find((candidate) => candidate.trim().length > 0) ?? "";
  const clean = toPlainText(line);
  return clean.length > limit ? `${clean.slice(0, limit - 1)}…` : clean;
}

export async function buildSearchIndex(): Promise<SearchDocument[]> {
  const [articles, entries] = await Promise.all([publishedArticles(), feedEntries()]);

  const articleDocs: SearchDocument[] = articles.map((article) => ({
    title: article.data.title,
    description: article.data.description,
    href: articleHref(article),
    category: article.data.category,
    tags: article.data.tags,
    publishedAt: article.data.publishedAt.toISOString(),
    text: toPlainText(article.body ?? ""),
    kind: "article",
    avatar: personaById("dawit").avatar,
  }));

  const noteDocs: SearchDocument[] = entries
    .filter((entry) => entry.kind === "note")
    .map((entry) => {
      /* Narrowed by the filter above; the union keeps `note` off an article. */
      const body = entry.kind === "note" ? (entry.note.body ?? "") : "";
      const text = toPlainText(body);
      return {
        title: firstLineOf(body, 80),
        description: text.slice(0, 200),
        href: entry.href,
        category: "Note",
        tags: entry.topics,
        publishedAt: entry.publishedAt.toISOString(),
        text,
        kind: "note" as const,
        avatar: entry.persona.avatar,
      };
    });

  return [...articleDocs, ...noteDocs].toSorted((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );
}
