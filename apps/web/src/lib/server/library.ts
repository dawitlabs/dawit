import { and, desc, eq } from "drizzle-orm";

import { getDatabase } from "./db";
import { readArticle, savedArticle } from "./db/schema";

/**
 * Saves or unsaves, and reports the state it settled on.
 *
 * The caller sends what it wants rather than "toggle", so two taps racing each
 * other converge instead of cancelling out. A toggle computed from a count the
 * client last saw is a lost update waiting for a slow connection.
 */
export async function setSaved(input: {
  userId: string;
  articleSlug: string;
  saved: boolean;
}): Promise<boolean> {
  const db = getDatabase();
  if (!db) return false;

  if (!input.saved) {
    await db
      .delete(savedArticle)
      .where(
        and(eq(savedArticle.userId, input.userId), eq(savedArticle.articleSlug, input.articleSlug)),
      );
    return false;
  }

  await db
    .insert(savedArticle)
    .values({ userId: input.userId, articleSlug: input.articleSlug })
    .onConflictDoNothing({ target: [savedArticle.userId, savedArticle.articleSlug] });

  return true;
}

/**
 * Records that this reader reached the end of this article.
 *
 * Idempotent against the unique index, and deliberately not an update: the
 * first time someone finished it is the fact worth keeping. Re-reading a post
 * should not move it to the top of a history as though it were new.
 */
export async function markRead(userId: string, articleSlug: string): Promise<void> {
  const db = getDatabase();
  if (!db) return;

  await db
    .insert(readArticle)
    .values({ userId, articleSlug })
    .onConflictDoNothing({ target: [readArticle.userId, readArticle.articleSlug] });
}

export type LibraryEntry = { articleSlug: string; at: Date };

export async function listSaved(userId: string): Promise<LibraryEntry[]> {
  const db = getDatabase();
  if (!db) return [];

  const rows = await db
    .select({ articleSlug: savedArticle.articleSlug, at: savedArticle.createdAt })
    .from(savedArticle)
    .where(eq(savedArticle.userId, userId))
    .orderBy(desc(savedArticle.createdAt));

  return rows;
}

export async function listRead(userId: string): Promise<LibraryEntry[]> {
  const db = getDatabase();
  if (!db) return [];

  const rows = await db
    .select({ articleSlug: readArticle.articleSlug, at: readArticle.readAt })
    .from(readArticle)
    .where(eq(readArticle.userId, userId))
    .orderBy(desc(readArticle.readAt));

  return rows;
}
