import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";

import { trustedAvatar } from "./avatar";
import { getDatabase } from "./db";
import { comment, MAX_COMMENT_DEPTH, user } from "./db/schema";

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
  depth: number;
  parentId: string | null;
  createdAt: Date;
  editedAt: Date | null;
  author: { id: string; name: string; image: string | null };
  isMine: boolean;
};

/**
 * One article's visible thread, oldest first.
 *
 * Ordered by `(created_at, id)` to match the index and to give a stable
 * sequence when two comments share a timestamp. A reply always follows its
 * parent, because a reply cannot be created before the comment it answers.
 */
export async function listComments(
  articleSlug: string,
  viewerId: string | null,
): Promise<CommentView[]> {
  const db = getDatabase();
  if (!db) return [];

  const rows = await db
    .select({
      id: comment.id,
      bodyHtml: comment.bodyHtml,
      depth: comment.depth,
      parentId: comment.parentId,
      createdAt: comment.createdAt,
      editedAt: comment.editedAt,
      authorId: user.id,
      authorName: user.name,
      authorImage: user.image,
    })
    .from(comment)
    .innerJoin(user, eq(comment.authorId, user.id))
    .where(and(eq(comment.articleSlug, articleSlug), eq(comment.status, "visible")))
    .orderBy(asc(comment.createdAt), asc(comment.id));

  return rows.map((row) => ({
    id: row.id,
    bodyHtml: row.bodyHtml,
    depth: row.depth,
    parentId: row.parentId,
    createdAt: row.createdAt,
    editedAt: row.editedAt,
    author: { id: row.authorId, name: row.authorName, image: trustedAvatar(row.authorImage) },
    isMine: viewerId !== null && row.authorId === viewerId,
  }));
}

/**
 * How many visible comments an article has.
 *
 * Separate from `listComments` because a signed-out reader is shown the size
 * of the conversation and not its contents, and the cheapest honest answer to
 * "how many" is a count in the index rather than a page of rows thrown away.
 */
export async function countComments(articleSlug: string): Promise<number> {
  const db = getDatabase();
  if (!db) return 0;

  const [row] = await db
    .select({ total: count() })
    .from(comment)
    .where(and(eq(comment.articleSlug, articleSlug), eq(comment.status, "visible")));

  return row?.total ?? 0;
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

/** One comment by id, shaped for rendering. */
async function getComment(id: string, viewerId: string | null): Promise<CommentView | null> {
  const db = getDatabase();
  if (!db) return null;

  const [row] = await db
    .select({
      id: comment.id,
      bodyHtml: comment.bodyHtml,
      depth: comment.depth,
      parentId: comment.parentId,
      createdAt: comment.createdAt,
      editedAt: comment.editedAt,
      authorId: user.id,
      authorName: user.name,
      authorImage: user.image,
    })
    .from(comment)
    .innerJoin(user, eq(comment.authorId, user.id))
    .where(and(eq(comment.id, id), eq(comment.status, "visible")));

  if (!row) return null;

  return {
    id: row.id,
    bodyHtml: row.bodyHtml,
    depth: row.depth,
    parentId: row.parentId,
    createdAt: row.createdAt,
    editedAt: row.editedAt,
    author: { id: row.authorId, name: row.authorName, image: trustedAvatar(row.authorImage) },
    isMine: viewerId !== null && row.authorId === viewerId,
  };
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
