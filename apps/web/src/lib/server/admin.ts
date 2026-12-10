import { ADMIN_EMAILS } from "astro:env/server";
import { and, count, countDistinct, desc, gte, isNotNull, sql } from "drizzle-orm";

import { getDatabase } from "./db";
import { pageEvent, user } from "./db/schema";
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

export type Overview = {
  views: number;
  readers: number;
  reads: number;
  sources: { label: string; views: number }[];
  articles: { slug: string; views: number; reads: number }[];
  campaigns: { label: string; views: number }[];
  outbound: { host: string; clicks: number }[];
};

const DAYS = 30;

const isKind = (kind: string) => sql`${pageEvent.kind} = ${kind}`;

export async function readOverview(): Promise<Overview | null> {
  const db = getDatabase();
  if (!db) return null;

  const since = sql`now() - interval '${sql.raw(String(DAYS))} days'`;
  const recent = and(gte(pageEvent.createdAt, since));

  const [totals] = await db
    .select({
      views: count(sql`case when ${pageEvent.kind} = 'view' then 1 end`),
      reads: count(sql`case when ${pageEvent.kind} = 'read' then 1 end`),
      readers: countDistinct(pageEvent.visitor),
    })
    .from(pageEvent)
    .where(recent);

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
    views: totals?.views ?? 0,
    reads: totals?.reads ?? 0,
    readers: totals?.readers ?? 0,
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
