import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { and, asc, count, eq } from "drizzle-orm";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";

import { getDatabase } from "./db";
import { comment, MAX_COMMENT_DEPTH, user } from "./db/schema";
import { FALLBACK_NAME, normalizeDisplayName, safeAvatarUrl } from "../identity";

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
  // No `data-*`, no `style`, no `id`.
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

/*
 * Astro's processor slugs every heading into an `id` after all user plugins
 * have run, so the sanitizer cannot prevent it: a comment `#### Install`
 * became `<h4 id="install">` and took over the article's own `#install`
 * fragment. After sanitizing, an h4 to h6 can carry no other attribute, so the
 * id is the only thing this can match.
 */
const HEADING_ID = /<h([4-6]) id="[^"]*">/g;

/**
 * Renders a comment's source to the HTML that will be stored.
 *
 * Sanitization happens inside the same pipeline that produced the tree, not
 * on a serialized string afterwards: there is no point at which unsanitized
 * HTML exists as text that something could decide to send.
 */
export async function renderCommentBody(body: string): Promise<string> {
  const { code } = await (await getProcessor()).render(body);
  return code.replace(HEADING_ID, "<h$1>");
}

type CommentStatus = "visible" | "hidden" | "deleted";

export type CommentView = {
  id: string;
  /** Empty for a tombstone. */
  bodyHtml: string;
  depth: number;
  parentId: string | null;
  createdAt: Date;
  editedAt: Date | null;
  /** Null for a tombstone: a removed comment has no author to show. */
  author: { id: string; name: string; image: string | null } | null;
  status: CommentStatus;
  isMine: boolean;
};

type Row = {
  id: string;
  bodyHtml: string;
  depth: number;
  parentId: string | null;
  createdAt: Date;
  editedAt: Date | null;
  status: string;
  authorId: string | null;
  authorName: string | null;
  authorImage: string | null;
};

const columns = {
  id: comment.id,
  bodyHtml: comment.bodyHtml,
  depth: comment.depth,
  parentId: comment.parentId,
  createdAt: comment.createdAt,
  editedAt: comment.editedAt,
  status: comment.status,
  authorId: comment.authorId,
  authorName: user.name,
  authorImage: user.image,
};

function isStatus(value: string): value is CommentStatus {
  return value === "visible" || value === "hidden" || value === "deleted";
}

/**
 * A row as a reader may see it.
 *
 * The name and picture pass through the same rules sign-up applies, so a row
 * written before those rules, or by hand, is still safe to render.
 */
function present(row: Row, viewerId: string | null, revealHidden: boolean): CommentView {
  const status = isStatus(row.status) ? row.status : "deleted";
  const shown = status === "visible" || (status === "hidden" && revealHidden);

  return {
    id: row.id,
    bodyHtml: shown ? row.bodyHtml : "",
    depth: row.depth,
    parentId: row.parentId,
    createdAt: row.createdAt,
    editedAt: shown ? row.editedAt : null,
    author:
      shown && row.authorId
        ? {
            id: row.authorId,
            name: normalizeDisplayName(row.authorName) ?? FALLBACK_NAME,
            image: safeAvatarUrl(row.authorImage),
          }
        : null,
    status: shown ? status : "deleted",
    isMine: shown && viewerId !== null && row.authorId === viewerId,
  };
}

/**
 * One article's thread, oldest first.
 *
 * A removed or hidden comment that still has a visible reply beneath it is
 * kept as a tombstone, with no text and no author, so the reply still reads
 * as an answer to something and the thread keeps its shape. One with no
 * visible descendants is left out. A moderator (`revealHidden`) sees hidden
 * comments in full so they can be restored.
 *
 * Ordered by `(created_at, id)` to match the index and to give a stable
 * sequence when two comments share a timestamp.
 */
export async function listComments(
  articleSlug: string,
  viewerId: string | null,
  options: { revealHidden?: boolean } = {},
): Promise<CommentView[]> {
  const db = getDatabase();
  if (!db) return [];

  const rows = await db
    .select(columns)
    .from(comment)
    .leftJoin(user, eq(comment.authorId, user.id))
    .where(eq(comment.articleSlug, articleSlug))
    .orderBy(asc(comment.createdAt), asc(comment.id));

  const revealHidden = options.revealHidden ?? false;
  const views = rows.map((row) => present(row, viewerId, revealHidden));
  const byId = new Map(views.map((view) => [view.id, view]));

  const keep = new Set<string>();
  for (const view of views) {
    if (view.status === "deleted") continue;
    let current: CommentView | undefined = view;
    while (current && !keep.has(current.id)) {
      keep.add(current.id);
      current = current.parentId ? byId.get(current.parentId) : undefined;
    }
  }

  return views.filter((view) => keep.has(view.id));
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
  | { ok: true; comment: CommentView; created: boolean }
  | { ok: false; error: "parent-missing" | "too-deep" | "write-failed" };

/**
 * Writes one comment.
 *
 * The depth is read from the parent row rather than accepted from the
 * client, so a request claiming `depth: 0` on a deep reply cannot flatten a
 * thread, and the bound is enforced by the column's own CHECK as well as here.
 *
 * `created` is false when an idempotency key matched an earlier submission and
 * the existing comment was returned: the caller uses it so a retried reply
 * does not notify anyone a second time.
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
     * The parent must be visible and belong to the same article. Without the
     * article check a reply can be attached across articles, which would
     * render it under a thread its author never saw.
     */
    if (!parent || parent.articleSlug !== input.articleSlug) {
      return { ok: false, error: "parent-missing" };
    }
    if (parent.depth + 1 > MAX_COMMENT_DEPTH) return { ok: false, error: "too-deep" };
    depth = parent.depth + 1;
  }

  const bodyHtml = await renderCommentBody(input.body);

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

  const createdId = inserted[0]?.id;

  /*
   * A replayed submission inserts nothing, so the existing row is read back by
   * its idempotency key and the retry returns the comment the first attempt
   * created. With no key there is nothing to look up and an empty insert is a
   * genuine failure.
   */
  const id =
    createdId ??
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

  const [row] = await db
    .select(columns)
    .from(comment)
    .leftJoin(user, eq(comment.authorId, user.id))
    .where(and(eq(comment.id, id), eq(comment.status, "visible")));

  if (!row) return { ok: false, error: "write-failed" };
  return { ok: true, comment: present(row, input.authorId, false), created: Boolean(createdId) };
}

/**
 * Removes a comment the viewer wrote.
 *
 * Ownership is part of the WHERE clause rather than a check before it: a
 * separate read-then-delete can be raced, and a delete that matches zero rows
 * because the comment belongs to somebody else is indistinguishable here from
 * one that was already gone, which is the right answer to give either way.
 *
 * Soft, because a reply may hang off this row. The parent foreign key is
 * RESTRICT, so a hard delete with replies beneath it would fail anyway.
 */
export async function deleteOwnComment(id: string, authorId: string): Promise<boolean> {
  const db = getDatabase();
  if (!db) return false;

  const deleted = await db
    .update(comment)
    .set({ status: "deleted", body: "", bodyHtml: "", updatedAt: new Date() })
    .where(and(eq(comment.id, id), eq(comment.authorId, authorId), eq(comment.status, "visible")))
    .returning({ id: comment.id });

  return deleted.length > 0;
}
