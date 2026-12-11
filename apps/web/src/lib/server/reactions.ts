import { and, count, desc, eq } from "drizzle-orm";

import { trustedAvatar } from "./avatar";
import { getDatabase } from "./db";
import { reaction, REACTION_KINDS, user } from "./db/schema";

export type ReactionKind = (typeof REACTION_KINDS)[number];

export function isReactionKind(value: unknown): value is ReactionKind {
  return typeof value === "string" && (REACTION_KINDS as readonly string[]).includes(value);
}

export type ReactionState = {
  counts: Record<ReactionKind, number>;
  mine: ReactionKind[];
};

const emptyCounts = (): Record<ReactionKind, number> =>
  Object.fromEntries(REACTION_KINDS.map((kind) => [kind, 0])) as Record<ReactionKind, number>;

/**
 * Counts for one article, plus which of them this viewer has set.
 *
 * Both in one call because the button needs both to render: a count without
 * the viewer's own state cannot tell a pressed button from an unpressed one,
 * and rendering it unpressed until a second request lands makes every
 * reaction the reader has already given flicker off and on.
 */
export async function getReactionState(
  articleSlug: string,
  viewerId: string | null,
): Promise<ReactionState> {
  const db = getDatabase();
  if (!db) return { counts: emptyCounts(), mine: [] };

  const rows = await db
    .select({ kind: reaction.kind, total: count() })
    .from(reaction)
    .where(eq(reaction.articleSlug, articleSlug))
    .groupBy(reaction.kind);

  const counts = emptyCounts();
  for (const row of rows) {
    if (isReactionKind(row.kind)) counts[row.kind] = row.total;
  }

  if (!viewerId) return { counts, mine: [] };

  const mineRows = await db
    .select({ kind: reaction.kind })
    .from(reaction)
    .where(and(eq(reaction.articleSlug, articleSlug), eq(reaction.userId, viewerId)));

  return { counts, mine: mineRows.map((row) => row.kind).filter(isReactionKind) };
}

/**
 * Sets or clears one reaction.
 *
 * The unique index is what makes this safe to call from an optimistic UI: two
 * taps, two tabs or a replayed request all converge on one row, so the count
 * cannot be inflated by a client that fires twice. `onConflictDoNothing` is
 * the insert half of that; clearing is an idempotent delete.
 */
export async function setReaction(input: {
  articleSlug: string;
  userId: string;
  kind: ReactionKind;
  active: boolean;
}): Promise<ReactionState> {
  const db = getDatabase();
  if (!db) return { counts: emptyCounts(), mine: [] };

  if (input.active) {
    await db
      .insert(reaction)
      .values({ articleSlug: input.articleSlug, userId: input.userId, kind: input.kind })
      .onConflictDoNothing({
        target: [reaction.userId, reaction.articleSlug, reaction.kind],
      });
  } else {
    await db
      .delete(reaction)
      .where(
        and(
          eq(reaction.articleSlug, input.articleSlug),
          eq(reaction.userId, input.userId),
          eq(reaction.kind, input.kind),
        ),
      );
  }

  return getReactionState(input.articleSlug, input.userId);
}

/** One reader in the row of people who liked an article. */
export type Liker = {
  readonly name: string;
  readonly image: string | null;
};

/**
 * How many readers liked an article, and the first few of them by name.
 *
 * Public, and the privacy notice says so: liking is the one reaction that
 * puts a reader's name beside an article. The cap exists because the row is
 * a row of faces, not a directory; the total is counted separately so that
 * "and 584 more" is right however many faces are shown.
 */
export async function getLikers(
  articleSlug: string,
  limit = 18,
): Promise<{ total: number; likers: Liker[] }> {
  const db = getDatabase();
  if (db === null) return { total: 0, likers: [] };

  const [totals, rows] = await Promise.all([
    db
      .select({ total: count() })
      .from(reaction)
      .where(and(eq(reaction.articleSlug, articleSlug), eq(reaction.kind, "like"))),
    db
      .select({ name: user.name, image: user.image })
      .from(reaction)
      .innerJoin(user, eq(user.id, reaction.userId))
      .where(and(eq(reaction.articleSlug, articleSlug), eq(reaction.kind, "like")))
      .orderBy(desc(reaction.createdAt))
      .limit(limit),
  ]);

  return {
    total: totals[0]?.total ?? 0,
    likers: rows.map((row) => ({ name: row.name, image: trustedAvatar(row.image) })),
  };
}
