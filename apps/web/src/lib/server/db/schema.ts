import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  type AnyPgColumn,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/*
 * Identity. These four tables are Better Auth's own contract rather than this
 * project's design, so the column names follow what the library queries and
 * are not renamed to match local style.
 */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /*
   * Opt out of reply notifications. Default true because a reply nobody hears
   * about is a conversation that quietly dies, and the only mail this can
   * produce is addressed to someone who chose to write a comment.
   */
  notifyOnReply: boolean("notify_on_reply").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    idToken: text("id_token"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("account_user_id_idx").on(table.userId),
    // One row per provider identity. Without this a replayed OAuth callback
    // can link the same GitHub account to a user twice.
    uniqueIndex("account_provider_account_idx").on(table.providerId, table.accountId),
  ],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

/*
 * Better Auth's rate-limit counters. Kept in the database rather than in each
 * function instance's memory, where every instance counted on its own and the
 * sign-in and password-reset limits held only per instance.
 */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/*
 * Participation.
 *
 * An article is a Markdown file, not a row, so `article_slug` carries no
 * foreign key and nothing in the database can prove it names a real article.
 * That check therefore has to happen at the write boundary against the
 * published collection, every time, or this table becomes somewhere to write
 * unbounded rows keyed on strings nobody will ever read.
 */

export const MAX_COMMENT_DEPTH = 3;

export const comment = pgTable(
  "comment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    articleSlug: text("article_slug").notNull(),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // `AnyPgColumn` breaks the cycle: a self-reference would otherwise need
    // the table's own type while that type is still being inferred.
    parentId: uuid("parent_id").references((): AnyPgColumn => comment.id, {
      onDelete: "cascade",
    }),

    /*
     * Both the source and the rendering are stored. The source is what an
     * author edits; the HTML is sanitized once on write rather than on every
     * read, so the number of times the sanitizer has to be correct is the
     * number of comments rather than the number of page views, and no read
     * path exists that could serve unsanitized markup by forgetting a step.
     */
    body: text("body").notNull(),
    bodyHtml: text("body_html").notNull(),

    /*
     * Materialised rather than walked. Depth is needed on every render to
     * indent a thread, and recursing to find it turns one page of comments
     * into one query per reply.
     */
    depth: integer("depth").notNull().default(0),

    status: text("status").notNull().default("visible"),

    /*
     * Per the data architecture's idempotency invariant. A comment submitted
     * twice because a phone changed network mid-request is one comment.
     */
    idempotencyKey: text("idempotency_key"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    editedAt: timestamp("edited_at", { withTimezone: true }),
  },
  (table) => [
    /*
     * The read index. A thread is fetched by article and ordered oldest
     * first, and the cursor is `(created_at, id)` rather than an offset so
     * that a comment arriving mid-scroll cannot shift a page boundary and
     * duplicate or skip a row.
     */
    index("comment_article_created_idx").on(table.articleSlug, table.createdAt, table.id),
    index("comment_author_idx").on(table.authorId),
    index("comment_parent_idx").on(table.parentId),

    /*
     * Not partial, deliberately. Postgres treats NULLs as distinct in a
     * unique index, so a comment with no key never collides with another and
     * the `WHERE idempotency_key IS NOT NULL` this carried bought nothing.
     * It cost something, though: `ON CONFLICT (author_id, idempotency_key)`
     * cannot infer a partial index unless the statement repeats its
     * predicate, so every insert failed with "no unique or exclusion
     * constraint matching the ON CONFLICT specification" while the index
     * itself was enforcing correctly.
     */
    uniqueIndex("comment_author_idempotency_idx").on(table.authorId, table.idempotencyKey),

    check(
      "comment_depth_bounded",
      sql`${table.depth} between 0 and ${sql.raw(String(MAX_COMMENT_DEPTH))}`,
    ),
    /*
     * A deleted comment is exempt. Removing one blanks its text but keeps the
     * row, because a reply hangs off it, so "non-empty" is a rule about a
     * comment that is still saying something.
     */
    check(
      "comment_body_not_empty",
      sql`${table.status} = 'deleted' or length(btrim(${table.body})) > 0`,
    ),
    check("comment_body_bounded", sql`length(${table.body}) <= 4000`),
    check("comment_status_known", sql`${table.status} in ('visible', 'hidden', 'deleted')`),
    // A comment cannot be its own parent. Deeper cycles are prevented by the
    // depth bound, since a cycle requires a child at or below its ancestor.
    check(
      "comment_not_own_parent",
      sql`${table.parentId} is null or ${table.parentId} <> ${table.id}`,
    ),
  ],
);

/*
 * A reader liking a comment. The composite key is what makes the like button
 * idempotent: a double tap or a replayed request is still one row, so a
 * client cannot inflate a count by sending the same like again.
 */
export const commentLike = pgTable(
  "comment_like",
  {
    commentId: uuid("comment_id")
      .notNull()
      .references(() => comment.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.commentId, table.userId] })],
);

export const REACTION_KINDS = ["like", "useful", "disagree"] as const;

export const reaction = pgTable(
  "reaction",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    articleSlug: text("article_slug").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    /*
     * The invariant the data architecture names first: one reaction per user
     * per article per kind, enforced here rather than by the button's
     * disabled state. A double tap, two tabs and a replayed request all
     * collapse to one row, so the count cannot be inflated by a client.
     */
    uniqueIndex("reaction_user_article_kind_idx").on(table.userId, table.articleSlug, table.kind),
    index("reaction_article_idx").on(table.articleSlug, table.kind),
    check("reaction_kind_known", sql`${table.kind} in ('like', 'useful', 'disagree')`),
  ],
);

/**
 * An article a reader kept.
 *
 * The slug carries no foreign key for the same reason the comment's does not:
 * an article is a file in the repository, not a row. The unique index is what
 * makes the save button idempotent, so a double tap is one row rather than a
 * list with duplicates in it.
 */
export const savedArticle = pgTable(
  "saved_article",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    articleSlug: text("article_slug").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("saved_user_article_idx").on(table.userId, table.articleSlug),
    index("saved_user_created_idx").on(table.userId, table.createdAt),
  ],
);

/**
 * An article a reader finished.
 *
 * Written once, when the end of the article comes into view, and never
 * updated: the first time someone reached the end is the fact worth keeping,
 * and `onConflictDoNothing` against the unique index means re-reading does not
 * rewrite history or inflate anything.
 */
export const readArticle = pgTable(
  "read_article",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    articleSlug: text("article_slug").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("read_user_article_idx").on(table.userId, table.articleSlug),
    index("read_user_at_idx").on(table.userId, table.readAt),
  ],
);

export const PAGE_EVENT_KINDS = ["view", "read", "outbound"] as const;

/**
 * One anonymous event: a page viewed, an article finished, a link followed out.
 *
 * No cookie, no IP and no user id. `visitor` is a hash of the request's address
 * and user agent salted with the day and a server secret, so two events from
 * one reader group together within a day and become unlinkable after it. That
 * is what keeps this outside the consent banner: there is no identifier here
 * that survives to tomorrow, and nothing that points back at a person.
 *
 * The UTM columns are the five the standard actually defines. Campaign
 * attribution that cannot be read off a link someone really pasted is a column
 * that stays null forever.
 */
export const pageEvent = pgTable(
  "page_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").notNull(),
    path: text("path").notNull(),
    articleSlug: text("article_slug"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmContent: text("utm_content"),
    utmTerm: text("utm_term"),
    refHost: text("ref_host"),
    outboundHost: text("outbound_host"),
    visitor: text("visitor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("page_event_kind_known", sql`${table.kind} in ('view', 'read', 'outbound')`),
    index("page_event_at_idx").on(table.createdAt),
    index("page_event_path_at_idx").on(table.path, table.createdAt),
    index("page_event_source_at_idx").on(table.utmSource, table.createdAt),
  ],
);

/**
 * A note: a short post written in the admin and published straight to the
 * feed, with no rebuild in between.
 *
 * Articles stay as markdown in the repository, where git is their history and
 * a pull request is their review. Notes are the opposite kind of writing —
 * frequent, short, and worth nothing if publishing one takes a build — so
 * they live here and the feed reads them at request time.
 *
 * The body is stored twice for the same reason a comment is: the source is
 * what the author edits, and the HTML is sanitized once on write, so the
 * number of times the sanitizer has to be right is the number of notes rather
 * than the number of page views.
 */
export const note = pgTable(
  "note",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    /*
     * The note's address. Generated from the first line on first publish and
     * then frozen: a slug that followed an edit would break every link to the
     * note that already exists.
     */
    slug: text("slug").notNull(),

    body: text("body").notNull(),
    bodyHtml: text("body_html").notNull(),

    /** Which of the site's identities posted it. See src/data/personas.ts. */
    persona: text("persona").notNull(),

    /*
     * Postgres arrays rather than a join table. A note's tags are read on
     * every feed render and written only with the note itself, so the join
     * would cost a query per render to save a normalisation nobody queries
     * across.
     */
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),

    /** What the note is about, when it is about something elsewhere. */
    link: text("link"),

    status: text("status").notNull().default("draft"),

    /*
     * When it should appear, which is not the same as when it was written: a
     * note can be composed now and dated for later, and the feed filters on
     * this rather than on `createdAt`.
     */
    publishedAt: timestamp("published_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("note_slug_idx").on(table.slug),
    check("note_status_known", sql`${table.status} in ('draft', 'published')`),
    /*
     * The feed's only query: published notes, newest first. A published note
     * always has a date, which the check enforces rather than the code
     * remembering to.
     */
    index("note_published_idx").on(table.status, table.publishedAt.desc()),
    check(
      "note_published_has_date",
      sql`${table.status} = 'draft' or ${table.publishedAt} is not null`,
    ),
  ],
);

export type DraftContent = {
  title: string;
  description: string;
  category: string;
  tags: string[];
  slug: string;
  body: string;
  featured: boolean;
  /** When the article it revises was published, as ISO text. */
  publishedAt: string | null;
  updatedAt: string | null;
  /** The repository's version of the file it revises, to notice a change made elsewhere. */
  version: string | null;
};

/** An article being written. Published ones are files in the repository, which is public. */
export const articleDraft = pgTable("article_draft", {
  id: uuid("id").primaryKey(),
  /** The published article this revises. One revision at a time. */
  article: text("article").unique(),
  content: jsonb("content").$type<DraftContent>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
