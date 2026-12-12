import type { APIRoute } from "astro";

import { feedEntries, MIN_INDEXABLE_TAG_ENTRIES, type FeedEntry } from "../lib/feed";
import { site } from "../site";

/**
 * Server-rendered and cached at the edge for a minute, like the feed: notes
 * are published from the studio without a build, and a sitemap baked at
 * build time would never list them.
 */
export const prerender = false;

type Entry = { path: string; lastmod: Date | undefined };

function lastModified(entry: FeedEntry): Date {
  return entry.kind === "article"
    ? (entry.article.data.updatedAt ?? entry.publishedAt)
    : entry.note.updatedAt;
}

/** Only tag pages that index themselves; listing a noindexed page is a contradiction. */
function indexableTags(entries: readonly FeedEntry[]): Entry[] {
  const byTag = new Map<string, FeedEntry[]>();
  for (const entry of entries) {
    for (const tag of entry.topics) {
      byTag.set(tag, [...(byTag.get(tag) ?? []), entry]);
    }
  }

  return [...byTag.entries()]
    .filter(([, tagged]) => tagged.length >= MIN_INDEXABLE_TAG_ENTRIES)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([tag, tagged]) => ({
      path: `/tags/${tag}/`,
      lastmod: tagged[0] ? lastModified(tagged[0]) : undefined,
    }));
}

export const GET: APIRoute = async () => {
  const entries = await feedEntries();
  const newest = entries[0]?.publishedAt;

  const urls: Entry[] = [
    { path: "/", lastmod: newest },
    { path: "/writing/", lastmod: entries.find((entry) => entry.kind === "article")?.publishedAt },
    { path: "/about/", lastmod: undefined },
    { path: "/contact/", lastmod: undefined },
    ...entries.map((entry) => ({
      /* A note that links elsewhere still has its own permalink here. */
      path: entry.kind === "note" ? `/notes/${entry.note.slug}/` : entry.href,
      lastmod: lastModified(entry),
    })),
    ...indexableTags(entries),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(({ path, lastmod }) => {
      const loc = new URL(path, site.url).href;
      const stamp = lastmod ? `\n    <lastmod>${lastmod.toISOString()}</lastmod>` : "";
      return `  <url>\n    <loc>${loc}</loc>${stamp}\n  </url>`;
    })
    .join("\n")}\n</urlset>\n`;

  return new Response(body, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, s-maxage=60, stale-while-revalidate=600",
    },
  });
};
