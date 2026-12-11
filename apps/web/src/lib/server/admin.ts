import { ADMIN_EMAILS } from "astro:env/server";
import { and, count, countDistinct, desc, gte, isNotNull, lt, sql } from "drizzle-orm";

import { getDatabase } from "./db";
import { comment, pageEvent, reaction, user } from "./db/schema";
import { getViewer } from "./participation";

/*
 * Admin is an allowlist of addresses, not a column and not a flag on the user
 * row. Email and password sign-up is open, so anything a reader can set about
 * themselves is something they can grant themselves. An address only lands
 * here by being put in the deployment's own environment.
 */
const allowed = new Set(
  (ADMIN_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean),
);

/** The allowlist, lowercased, for queries that mark the owner's own rows. */
export const adminEmails: readonly string[] = [...allowed];

/**
 * Whether this request may read the site's measurements.
 *
 * The address has to be verified as well as listed. Without that check a
 * stranger who signs up claiming a listed address would be let in before ever
 * proving they can read its mail.
 */
export async function isAdmin(request: Request): Promise<boolean> {
  if (allowed.size === 0) return false;
  const viewer = await getViewer(request);
  if (viewer.state !== "signed-in" || !viewer.user.emailVerified) return false;
  return allowed.has(viewer.user.email.toLowerCase());
}

/** The windows the studio offers. Validated here so the value can be interpolated. */
export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];

export const asPeriod = (value: string | null): Period =>
  PERIODS.find((days) => String(days) === value) ?? 30;

export type Overview = {
  days: Period;
  views: number;
  readers: number;
  reads: number;
  /** The same three totals one window earlier, for the change against it. */
  previous: { views: number; readers: number; reads: number };
  /** One entry per day across the window, gaps filled with zero. */
  daily: { day: string; views: number }[];
  sources: { label: string; views: number }[];
  articles: { slug: string; views: number; reads: number }[];
  campaigns: { label: string; views: number }[];
  outbound: { host: string; clicks: number }[];
};

const isKind = (kind: string) => sql`${pageEvent.kind} = ${kind}`;

const countViews = count(sql`case when ${pageEvent.kind} = 'view' then 1 end`);
const countReads = count(sql`case when ${pageEvent.kind} = 'read' then 1 end`);

export async function readOverview(days: Period = 30): Promise<Overview | null> {
  const db = getDatabase();
  if (!db) return null;

  const window = sql`now() - interval '${sql.raw(String(days))} days'`;
  const windowBefore = sql`now() - interval '${sql.raw(String(days * 2))} days'`;
  const recent = and(gte(pageEvent.createdAt, window));

  const [totals] = await db
    .select({ views: countViews, reads: countReads, readers: countDistinct(pageEvent.visitor) })
    .from(pageEvent)
    .where(recent);

  /* The window before this one, so each figure can be shown against it. */
  const [earlier] = await db
    .select({ views: countViews, reads: countReads, readers: countDistinct(pageEvent.visitor) })
    .from(pageEvent)
    .where(and(gte(pageEvent.createdAt, windowBefore), lt(pageEvent.createdAt, window)));

  /*
   * generate_series supplies the days, not the rows: a day nobody visited has
   * no row to group, and a chart that simply skips it draws a slope between
   * the days either side as though the traffic had been spread across it.
   */
  const buckets = await db.execute<{ day: string; views: number }>(sql`
    select to_char(d, 'YYYY-MM-DD') as day,
           count(e.id)::int as views
    from generate_series(date_trunc('day', ${window}), date_trunc('day', now()), interval '1 day') d
    left join ${pageEvent} e
      on date_trunc('day', e.created_at) = d and e.kind = 'view'
    group by d
    order by d
  `);

  const sources = await db
    .select({
      label: sql<string>`coalesce(${pageEvent.utmSource}, ${pageEvent.refHost}, 'direct')`,
      views: count(),
    })
    .from(pageEvent)
    .where(and(recent, isKind("view")))
    .groupBy(sql`1`)
    .orderBy(desc(count()))
    .limit(10);

  const articles = await db
    .select({
      slug: pageEvent.articleSlug,
      views: count(sql`case when ${pageEvent.kind} = 'view' then 1 end`),
      reads: count(sql`case when ${pageEvent.kind} = 'read' then 1 end`),
    })
    .from(pageEvent)
    .where(and(recent, isNotNull(pageEvent.articleSlug)))
    .groupBy(pageEvent.articleSlug)
    .orderBy(desc(count(sql`case when ${pageEvent.kind} = 'view' then 1 end`)))
    .limit(10);

  const campaigns = await db
    .select({ label: sql<string>`${pageEvent.utmCampaign}`, views: count() })
    .from(pageEvent)
    .where(and(recent, isKind("view"), isNotNull(pageEvent.utmCampaign)))
    .groupBy(pageEvent.utmCampaign)
    .orderBy(desc(count()))
    .limit(10);

  const outbound = await db
    .select({ host: sql<string>`${pageEvent.outboundHost}`, clicks: count() })
    .from(pageEvent)
    .where(and(recent, isKind("outbound"), isNotNull(pageEvent.outboundHost)))
    .groupBy(pageEvent.outboundHost)
    .orderBy(desc(count()))
    .limit(10);

  return {
    days,
    views: totals?.views ?? 0,
    reads: totals?.reads ?? 0,
    readers: totals?.readers ?? 0,
    previous: {
      views: earlier?.views ?? 0,
      reads: earlier?.reads ?? 0,
      readers: earlier?.readers ?? 0,
    },
    daily: buckets.rows.map((row) => ({ day: row.day, views: Number(row.views) })),
    sources: sources.map((row) => ({ label: row.label, views: row.views })),
    articles: articles.map((row) => ({ slug: row.slug ?? "", views: row.views, reads: row.reads })),
    campaigns: campaigns.map((row) => ({ label: row.label, views: row.views })),
    outbound: outbound.map((row) => ({ host: row.host, clicks: row.clicks })),
  };
}

/** One reader, as the studio lists them. */
export type ReaderRow = {
  name: string;
  email: string;
  verified: boolean;
  comments: number;
  likes: number;
  joined: Date;
};

/**
 * Everyone with an account, newest first.
 *
 * The counts come from two correlated subqueries rather than two joins: a
 * join against both comment and reaction multiplies the rows together, which
 * reports a reader with three comments and two likes as having six of each.
 */
export async function readReaders(limit = 200): Promise<ReaderRow[]> {
  const db = getDatabase();
  if (!db) return [];

  const rows = await db
    .select({
      name: user.name,
      email: user.email,
      verified: user.emailVerified,
      joined: user.createdAt,
      comments: sql<number>`(
        select count(*)::int from "comment" where "comment"."author_id" = "user"."id"
      )`,
      likes: sql<number>`(
        select count(*)::int from "reaction"
        where "reaction"."user_id" = "user"."id" and "reaction"."kind" = 'like'
      )`,
    })
    .from(user)
    .orderBy(desc(user.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    name: row.name,
    email: row.email,
    verified: row.verified,
    comments: row.comments,
    likes: row.likes,
    joined: row.joined,
  }));
}

/** Lifetime counts for one post, keyed by the slug its events and reactions carry. */
export type PostStats = { views: number; reads: number; likes: number; comments: number };

/**
 * Every post's lifetime counts in three grouped queries, rather than three per
 * post: the posts list shows them on every card.
 */
export async function readPostStats(): Promise<Map<string, PostStats>> {
  const stats = new Map<string, PostStats>();
  const db = getDatabase();
  if (!db) return stats;

  const [events, likes, comments] = await Promise.all([
    db
      .select({ slug: pageEvent.articleSlug, views: countViews, reads: countReads })
      .from(pageEvent)
      .where(isNotNull(pageEvent.articleSlug))
      .groupBy(pageEvent.articleSlug),
    db
      .select({ slug: reaction.articleSlug, total: count() })
      .from(reaction)
      .where(sql`${reaction.kind} = 'like'`)
      .groupBy(reaction.articleSlug),
    db
      .select({ slug: comment.articleSlug, total: count() })
      .from(comment)
      .where(sql`${comment.status} = 'visible'`)
      .groupBy(comment.articleSlug),
  ]);

  const entry = (slug: string): PostStats => {
    const existing = stats.get(slug);
    if (existing) return existing;
    const fresh = { views: 0, reads: 0, likes: 0, comments: 0 };
    stats.set(slug, fresh);
    return fresh;
  };

  for (const row of events) {
    if (row.slug === null) continue;
    Object.assign(entry(row.slug), { views: row.views, reads: row.reads });
  }
  for (const row of likes) entry(row.slug).likes = row.total;
  for (const row of comments) entry(row.slug).comments = row.total;

  return stats;
}
