import { eq, or } from "drizzle-orm";

import type { Database } from "./db";
import { comment, user, verification } from "./db/schema";

/** What the reader types to confirm. A phrase, so a stray click cannot delete an account. */
export const DELETE_CONFIRMATION = "delete my account";

/**
 * How recently the reader must have signed in to delete their account.
 *
 * A session lasts thirty days. A laptop left open should not be enough to
 * erase someone's account, so deletion asks for a sign-in from the last half
 * hour, which for a GitHub or Google reader is one click.
 */
export const FRESH_SESSION_SECONDS = 30 * 60;

export function isFreshSession(createdAt: Date, now = new Date()): boolean {
  return now.getTime() - createdAt.getTime() <= FRESH_SESSION_SECONDS * 1000;
}

export type DeletionResult = { deleted: boolean; tombstoned: number };

/**
 * Deletes one reader's account, in one transaction.
 *
 * 1. Every comment they wrote becomes a tombstone: text cleared, author link
 *    removed, idempotency key dropped. The row stays, so replies other readers
 *    hung off it keep their parent and the thread keeps its shape.
 * 2. Pending verification and reset tokens for them are removed.
 * 3. The user row is deleted. Sessions, linked provider accounts, reactions,
 *    saved articles and reading history cascade with it, which also signs
 *    them out everywhere.
 *
 * All or nothing: if any step fails the transaction rolls back and the
 * account is exactly as it was. The `comment_author_present` check means a
 * user delete that skipped step 1 cannot commit either. Repeating it for an
 * id that no longer exists is a no-op that reports `deleted: false`.
 */
export async function deleteAccount(db: Database, userId: string): Promise<DeletionResult> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ email: user.email })
      .from(user)
      .where(eq(user.id, userId))
      .for("update");
    if (!row) return { deleted: false, tombstoned: 0 };

    const tombstoned = await tx
      .update(comment)
      .set({
        status: "deleted",
        body: "",
        bodyHtml: "",
        authorId: null,
        idempotencyKey: null,
        editedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(comment.authorId, userId))
      .returning({ id: comment.id });

    await tx
      .delete(verification)
      .where(or(eq(verification.identifier, row.email), eq(verification.value, userId)));

    await tx.delete(user).where(eq(user.id, userId));

    return { deleted: true, tombstoned: tombstoned.length };
  });
}
