import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { and, asc, desc, eq, inArray, type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";

import { adminEmails } from "./admin";
import { trustedAvatar } from "./avatar";
import { getDatabase } from "./db";
import { comment, commentLike, MAX_COMMENT_DEPTH, user } from "./db/schema";

/**
 * What a comment may contain.
 *
 * An allowlist built by narrowing `rehype-sanitize`'s default rather than by
 * listing what to strip: anything added to HTML in future is excluded by
 * default instead of arriving permitted. The default schema already drops
 * script, style, event handlers and unknown protocols; this removes the rest
 * of what a comment has no business carrying.
 *
 * `h1` to `h3` are deliberately absent. A comment that can emit the same
 * heading levels as the article competes with the article's own outline, both
 * visually and for a screen reader walking the document by heading.
 */
const COMMENT_SCHEMA = {
  ...defaultSchema,
  tagNames: [
    "p",
    "br",
    "strong",
    "em",
    "del",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "a",
    "h4",
    "h5",
    "h6",
  ],
  attributes: {
    a: ["href"],
    // The language class Shiki and plain fences both emit, needed to style a
    // code block, and nothing else.
    code: [["className", /^language-[a-z0-9+#-]+$/]],
  },
  protocols: { href: ["http", "https", "mailto"] },
  // No `data-*`, no `style`, no `id`: an id from a comment can collide with
  // the article's own anchors and silently steal a fragment link.
  clobber: [],
  clobberPrefix: "comment-",
} satisfies typeof defaultSchema;

let processor: Awaited<ReturnType<typeof createMarkdownProcessor>> | undefined;

async function getProcessor() {
  processor ??= await createMarkdownProcessor({
    /*
     * Syntax highlighting is off. Shiki would run per comment per render and
     * emit inline colours, and a comment's code block is styled by the same
     * rules as the article's. The language class survives sanitization, so a
     * fence still says what it is.
     */
    syntaxHighlight: false,
    rehypePlugins: [[rehypeSanitize, COMMENT_SCHEMA]],
  });
  return processor;
}

/**
 * Renders a comment's source to the HTML that will be stored.
 *
 * Sanitization happens inside the same pipeline that produced the tree, not
 * on a serialized string afterwards: sanitizing the tree means there is no
 * point at which unsanitized HTML exists as text that something could decide
 * to send.
 */
async function renderCommentBody(body: string): Promise<string> {
  const { code } = await (await getProcessor()).render(body);
  return code;
}

export type CommentView = {
  id: string;
  bodyHtml: string;
  /** The markdown source, only for the viewer's own comments, so they can edit it. */
  body: string | null;
  depth: number;
  parentId: string | null;
  createdAt: Date;
  editedAt: Date | null;
  author: { name: string; image: string | null; isOwner: boolean };
  isMine: boolean;
  likes: number;
  likedByMe: boolean;
  likedByOwner: boolean;
};

const author = alias(user, "author");

/*
 * Whether the user row under `table` is the site owner: listed in ADMIN_EMAILS
 * and verified, the same rule `isAdmin` applies. The address is compared in
 * the database so that no email ever leaves it.
 */
const isOwner = (table: "author" | "liker"): SQL =>
  adminEmails.length === 0
    ? sql`false`
    : sql`(${sql.identifier(table)}.email_verified and lower(${sql.identifier(table)}.email) in ${adminEmails})`;

/**
 * Visible comments matching `filter`, oldest first, shaped for one viewer.
 *
 * Ordered by `(created_at, id)` to match the index and to give a stable
 * sequence when two comments share a timestamp. The like columns are
 * correlated subqueries on the like table's primary key, so a thread is one
 * query however many comments it has. They name `"comment"."id"` in full
 * because Drizzle renders an interpolated column without its table, which
 * inside a subquery would resolve to the like table's own columns.
 */
async function selectViews(filter: SQL, viewerId: string | null): Promise<CommentView[]> {
  const db = getDatabase();
  if (!db) return [];

  const rows = await db
    .select({
      id: comment.id,
      body: comment.body,
      bodyHtml: comment.bodyHtml,
      depth: comment.depth,
      parentId: comment.parentId,
      createdAt: comment.createdAt,
      editedAt: comment.editedAt,
      authorId: author.id,
      authorName: author.name,
      authorImage: author.image,
      authorIsOwner: sql<boolean>`${isOwner("author")}`,
      likes: sql<number>`(select count(*)::int from comment_like cl where cl.comment_id = "comment"."id")`,
      likedByMe: viewerId
        ? sql<boolean>`exists (select 1 from comment_like cl where cl.comment_id = "comment"."id" and cl.user_id = ${viewerId})`
        : sql<boolean>`false`,
      likedByOwner: sql<boolean>`exists (select 1 from comment_like cl join "user" liker on liker.id = cl.user_id where cl.comment_id = "comment"."id" and ${isOwner("liker")})`,
    })
    .from(comment)
    .innerJoin(author, eq(comment.authorId, author.id))
    .where(and(filter, eq(comment.status, "visible")))
    .orderBy(asc(comment.createdAt), asc(comment.id));

  return rows.map((row) => {
    const isMine = viewerId !== null && row.authorId === viewerId;
    return {
      id: row.id,
      bodyHtml: row.bodyHtml,
      body: isMine ? row.body : null,
      depth: row.depth,
      parentId: row.parentId,
      createdAt: row.createdAt,
      editedAt: row.editedAt,
      author: {
        name: row.authorName,
        image: trustedAvatar(row.authorImage),
        isOwner: row.authorIsOwner,
      },
      isMine,
      likes: row.likes,
      likedByMe: row.likedByMe,
      likedByOwner: row.likedByOwner,
    };
  });
}

/** One article's visible thread, oldest first. A reply always follows its parent. */
export function listComments(articleSlug: string, viewerId: string | null): Promise<CommentView[]> {
  return selectViews(eq(comment.articleSlug, articleSlug), viewerId);
}

/** One visible comment by id, shaped for rendering. */
async function getComment(id: string, viewerId: string | null): Promise<CommentView | null> {
  return (await selectViews(eq(comment.id, id), viewerId))[0] ?? null;
}

/** The article a visible comment belongs to, or null when there is no such comment. */
export async function commentArticle(id: string): Promise<string | null> {
  const db = getDatabase();
  if (!db) return null;

  const [row] = await db
    .select({ articleSlug: comment.articleSlug })
    .from(comment)
    .where(and(eq(comment.id, id), eq(comment.status, "visible")));

  return row?.articleSlug ?? null;
}

export type CreateResult =
  | { ok: true; comment: CommentView }
  | { ok: false; error: "parent-missing" | "too-deep" | "write-failed" };

/**
 * Writes one comment.
 *
 * The depth is read from the parent row inside the same statement rather than
 * accepted from the client, so a request claiming `depth: 0` on a deep reply
 * cannot flatten a thread, and the bound is enforced by the column's own
 * CHECK as well as here.
 */
export async function createComment(input: {
  articleSlug: string;
  authorId: string;
  body: string;
  parentId: string | null;
  idempotencyKey: string | null;
}): Promise<CreateResult> {
  const db = getDatabase();
  if (!db) return { ok: false, error: "write-failed" };

  let depth = 0;
  if (input.parentId) {
    const [parent] = await db
      .select({ depth: comment.depth, articleSlug: comment.articleSlug })
      .from(comment)
      .where(and(eq(comment.id, input.parentId), eq(comment.status, "visible")));

    /*
     * The parent must belong to the same article. Without this check a reply
     * can be attached across articles, which would render it under a thread
     * its author never saw.
     */
    if (!parent || parent.articleSlug !== input.articleSlug) {
      return { ok: false, error: "parent-missing" };
    }
    if (parent.depth + 1 > MAX_COMMENT_DEPTH) return { ok: false, error: "too-deep" };
    depth = parent.depth + 1;
  }

  const bodyHtml = await renderCommentBody(input.body);

  /*
   * `onConflictDoNothing` on the idempotency index turns a replayed submission
   * into no row rather than a duplicate. The existing comment is then read
   * back, so a retry after a dropped response still returns the comment the
   * first attempt created.
   */
  const inserted = await db
    .insert(comment)
    .values({
      articleSlug: input.articleSlug,
      authorId: input.authorId,
      body: input.body,
      bodyHtml,
      depth,
      parentId: input.parentId,
      idempotencyKey: input.idempotencyKey,
    })
    .onConflictDoNothing({
      target: [comment.authorId, comment.idempotencyKey],
    })
    .returning({ id: comment.id });

  /*
   * A replayed submission inserts nothing, so the existing row is read back by
   * its idempotency key and the retry returns the comment the first attempt
   * created. With no key there is nothing to look up and an empty insert is a
   * genuine failure.
   */
  const id =
    inserted[0]?.id ??
    (input.idempotencyKey
      ? (
          await db
            .select({ id: comment.id })
            .from(comment)
            .where(
              and(
                eq(comment.authorId, input.authorId),
                eq(comment.idempotencyKey, input.idempotencyKey),
              ),
            )
        )[0]?.id
      : undefined);

  if (!id) return { ok: false, error: "write-failed" };

  const view = await getComment(id, input.authorId);
  if (!view) return { ok: false, error: "write-failed" };
  return { ok: true, comment: view };
}

/**
 * Removes a comment the viewer wrote.
 *
 * Ownership is part of the WHERE clause rather than a check before it: a
 * separate read-then-delete can be raced, and a delete that matches zero rows
 * because the comment belongs to somebody else is indistinguishable here from
 * one that was already gone, which is the right answer to give either way.
 *
 * Soft, because a reply hangs off this row. Hard-deleting it would cascade and
 * silently take somebody else's words with it.
 */
export async function deleteOwnComment(id: string, authorId: string): Promise<boolean> {
  const db = getDatabase();
  if (!db) return false;

  const deleted = await db
    .update(comment)
    .set({ status: "deleted", body: "", bodyHtml: "", updatedAt: new Date() })
    .where(
      and(eq(comment.id, id), eq(comment.authorId, authorId), inArray(comment.status, ["visible"])),
    )
    .returning({ id: comment.id });

  return deleted.length > 0;
}

/**
 * Replaces the text of a comment the viewer wrote.
 *
 * Ownership is in the WHERE clause for the reason `deleteOwnComment` gives.
 * The source is re-rendered through the same sanitizing pipeline as a new
 * comment, so an edit is no way around it.
 */
export async function editOwnComment(input: {
  id: string;
  authorId: string;
  body: string;
}): Promise<CommentView | null> {
  const db = getDatabase();
  if (!db) return null;

  const bodyHtml = await renderCommentBody(input.body);
  const now = new Date();
  const updated = await db
    .update(comment)
    .set({ body: input.body, bodyHtml, editedAt: now, updatedAt: now })
    .where(
      and(
        eq(comment.id, input.id),
        eq(comment.authorId, input.authorId),
        eq(comment.status, "visible"),
      ),
    )
    .returning({ id: comment.id });

  if (updated.length === 0) return null;
  return getComment(input.id, input.authorId);
}

type LikeState = Pick<CommentView, "likes" | "likedByMe" | "likedByOwner">;

/**
 * Likes or unlikes a comment, converging on `active` however often it is sent.
 *
 * The comment must be visible and on the article the request names, so a
 * like cannot be attached to a hidden comment or counted under another page.
 * Null when it is neither.
 */
export async function setCommentLike(input: {
  commentId: string;
  articleSlug: string;
  userId: string;
  active: boolean;
}): Promise<LikeState | null> {
  const db = getDatabase();
  if (!db) return null;
  if ((await commentArticle(input.commentId)) !== input.articleSlug) return null;

  if (input.active) {
    await db
      .insert(commentLike)
      .values({ commentId: input.commentId, userId: input.userId })
      .onConflictDoNothing();
  } else {
    await db
      .delete(commentLike)
      .where(and(eq(commentLike.commentId, input.commentId), eq(commentLike.userId, input.userId)));
  }

  const view = await getComment(input.commentId, input.userId);
  return view && { likes: view.likes, likedByMe: view.likedByMe, likedByOwner: view.likedByOwner };
}

/** One comment as the studio lists it: whose, where, and what it says. */
export type ModerationRow = {
  id: string;
  articleSlug: string;
  body: string;
  bodyHtml: string;
  status: string;
  createdAt: Date;
  author: { name: string; email: string };
};

/**
 * The newest comments across the whole site, for moderation.
 *
 * Deliberately not viewer-scoped: this is the owner's view, and a hidden
 * comment has to be listed or it could never be restored. The gate is on the
 * route that calls it.
 */
export async function recentComments(limit = 100): Promise<ModerationRow[]> {
  const db = getDatabase();
  if (!db) return [];

  const rows = await db
    .select({
      id: comment.id,
      articleSlug: comment.articleSlug,
      body: comment.body,
      bodyHtml: comment.bodyHtml,
      status: comment.status,
      createdAt: comment.createdAt,
      name: user.name,
      email: user.email,
    })
    .from(comment)
    .innerJoin(user, eq(user.id, comment.authorId))
    .orderBy(desc(comment.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    articleSlug: row.articleSlug,
    body: row.body,
    bodyHtml: row.bodyHtml,
    status: row.status,
    createdAt: row.createdAt,
    author: { name: row.name, email: row.email },
  }));
}

/**
 * Hides or restores a comment.
 *
 * Hidden rather than deleted: the thread keeps its shape, a reply does not
 * lose its parent, and a moderation decision made in a hurry can be undone.
 */
export async function setCommentStatus(id: string, status: "visible" | "hidden"): Promise<boolean> {
  const db = getDatabase();
  if (!db) return false;

  const rows = await db
    .update(comment)
    .set({ status })
    .where(eq(comment.id, id))
    .returning({ id: comment.id });

  return rows.length > 0;
}
