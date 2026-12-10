import { getCollection, type CollectionEntry } from "astro:content";
import { defaultPersona, personaById, type Persona } from "../data/personas";
import { articleHref, readingMinutes, type Article } from "./articles";

export type Note = CollectionEntry<"notes">;

/**
 * One post in the feed. A note carries its body and renders inline; an
 * article carries a title and a summary and links out. They are one union
 * rather than one wide shape because every consumer branches on `kind`
 * anyway, and a union makes the fields that belong to only one of them
 * impossible to read from the other.
 */
export type FeedEntry = {
  readonly id: string;
  readonly href: string;
  readonly persona: Persona;
  readonly publishedAt: Date;
  readonly topics: readonly string[];
} & (
  | { readonly kind: "note"; readonly note: Note }
  | {
      readonly kind: "article";
      readonly article: Article;
      readonly title: string;
      readonly summary: string;
      readonly minutes: number;
    }
);

/** The divider ids the year rail links to, and the feed's `<dt>` anchors. */
export type FeedGroupId = "today" | "week" | "month" | `y${number}`;

export type FeedGroup = {
  readonly id: FeedGroupId;
  /** The divider's own words: "past week", "2026". */
  readonly occurrence: string;
  /** The rail's words for the same group, which are shorter. */
  readonly railLabel: string;
  readonly entries: readonly FeedEntry[];
};

export type Topic = {
  readonly id: string;
  readonly label: string;
  readonly count: number;
};

const DAY_MS = 86_400_000;

/**
 * Drafts render while developing and never in a production build, matching
 * how articles already behave. A seeded note is a draft until its author
 * rewrites it, so none of them can reach production by accident.
 */
async function publishedNotes(): Promise<Note[]> {
  const entries = await getCollection("notes", ({ data }) =>
    import.meta.env.DEV ? true : !data.draft,
  );
  return entries.toSorted((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

function entryFromArticle(article: Article): FeedEntry {
  return {
    kind: "article",
    id: article.id,
    href: articleHref(article),
    persona: defaultPersona,
    publishedAt: article.data.publishedAt,
    topics: article.data.tags,
    article,
    title: article.data.title,
    summary: article.data.description,
    minutes: readingMinutes(article),
  };
}

function entryFromNote(note: Note): FeedEntry {
  return {
    kind: "note",
    id: note.id,
    href: note.data.link ?? `/notes/${note.id}/`,
    persona: personaById(note.data.persona),
    publishedAt: note.data.publishedAt,
    topics: note.data.tags,
    note,
  };
}

/** Every post, newest first. */
export async function feedEntries(): Promise<FeedEntry[]> {
  const [articles, notes] = await Promise.all([
    getCollection("articles", ({ data }) => (import.meta.env.DEV ? true : !data.draft)),
    publishedNotes(),
  ]);
  return [...articles.map(entryFromArticle), ...notes.map(entryFromNote)].toSorted(
    (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime(),
  );
}

/**
 * Which divider an entry falls under.
 *
 * `now` is a parameter rather than a call to `Date.now()` so that one build
 * cannot put two posts published a second apart into different groups, and so
 * the grouping is testable. The boundaries are relative to build time, which
 * is what a static feed can offer: a page built on Monday still says "past
 * week" on Friday, and the year groups below it are stable regardless.
 */
function groupIdFor(publishedAt: Date, now: Date): FeedGroupId {
  const age = now.getTime() - publishedAt.getTime();
  if (age < DAY_MS) return "today";
  if (age < 7 * DAY_MS) return "week";
  if (age < 30 * DAY_MS) return "month";
  return `y${publishedAt.getUTCFullYear()}`;
}

function occurrenceFor(id: FeedGroupId): string {
  if (id === "today") return "today";
  if (id === "week") return "past week";
  if (id === "month") return "past month";
  return id.slice(1);
}

function railLabelFor(id: FeedGroupId): string {
  if (id === "today") return "Today";
  if (id === "week") return "Week";
  if (id === "month") return "Month";
  return id.slice(1);
}

/**
 * Groups the feed into the dividers it renders under, in feed order. Empty
 * groups are never emitted, so a site with three posts gets one divider
 * rather than four with three of them blank.
 */
export function groupFeed(entries: readonly FeedEntry[], now: Date = new Date()): FeedGroup[] {
  const buckets = new Map<FeedGroupId, FeedEntry[]>();
  for (const entry of entries) {
    const id = groupIdFor(entry.publishedAt, now);
    const bucket = buckets.get(id);
    if (bucket) bucket.push(entry);
    else buckets.set(id, [entry]);
  }

  return [...buckets.entries()].map(([id, groupEntries]) => ({
    id,
    occurrence: occurrenceFor(id),
    railLabel: railLabelFor(id),
    entries: groupEntries,
  }));
}

/**
 * The topic rail's rows, in the order it renders them: everything, then the
 * two kinds, then each tag by how often it is used. A tag used once is still
 * listed, because the rail is also the site's tag index.
 */
export function feedTopics(entries: readonly FeedEntry[]): Topic[] {
  const notes = entries.filter((entry) => entry.kind === "note").length;
  const articles = entries.length - notes;

  const tagCounts = new Map<string, number>();
  for (const entry of entries) {
    for (const tag of entry.topics) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }

  /*
   * The rail is a filter, not a tag index: past about a dozen rows it stops
   * being scannable and starts pushing the feed off-centre, because the
   * column is sized by its longest label. The tail is still reachable from
   * each card's own chips and from /tags.
   */
  const MAX_TAG_ROWS = 8;

  const tags = [...tagCounts.entries()]
    .toSorted(([aTag, aCount], [bTag, bCount]) =>
      bCount === aCount ? aTag.localeCompare(bTag) : bCount - aCount,
    )
    .slice(0, MAX_TAG_ROWS)
    .map(([id, count]) => ({ id, label: id, count }));

  const kinds: Topic[] = [
    { id: "all", label: "all", count: entries.length },
    { id: "notes", label: "notes", count: notes },
    { id: "articles", label: "articles", count: articles },
  ];

  return [...kinds, ...tags].filter((topic) => topic.count > 0);
}

/**
 * The topic ids one entry matches, written onto the card so the rail's
 * filtering is a CSS attribute match rather than a script.
 */
export function entryTopicList(entry: FeedEntry): string {
  const kind = entry.kind === "note" ? "notes" : "articles";
  return ["all", kind, ...entry.topics].join(" ");
}

/** How many personas actually appear in the feed, which decides if the rail renders. */
export function feedPersonas(entries: readonly FeedEntry[]): Array<{
  persona: Persona;
  count: number;
}> {
  const counts = new Map<string, { persona: Persona; count: number }>();
  for (const entry of entries) {
    const existing = counts.get(entry.persona.id);
    if (existing) existing.count += 1;
    else counts.set(entry.persona.id, { persona: entry.persona, count: 1 });
  }
  return [...counts.values()].toSorted((a, b) => b.count - a.count);
}
