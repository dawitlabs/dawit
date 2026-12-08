import { MODERATOR_USER_IDS } from "astro:env/server";
import { and, eq } from "drizzle-orm";

import type { Database } from "./db";
import { comment, moderationAction } from "./db/schema";

const moderators = new Set(
  (MODERATOR_USER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
);

/**
 * Whether this user may hide and restore comments.
 *
 * A list of user ids in the environment rather than a role column: there is
 * one owner, and a role that can be granted by writing a row is a privilege
 * escalation waiting for an injection. Changing it is a deploy, which is
 * audited by the platform.
 */
export function isModerator(userId: string): boolean {
  return moderators.has(userId);
}

export type ModerationAction = "hide" | "restore";

export type ModerationResult = { ok: true } | { ok: false; error: "not-found" };

/**
 * Hides or restores one comment and records who did it, in one transaction.
 *
 * Only `visible` to `hidden` and back. A comment its author deleted stays
 * deleted: restoring it would publish words its author withdrew. The state
 * change and the audit row commit together or not at all.
 */
export async function moderateComment(
  db: Database,
  input: {
    commentId: string;
    moderatorId: string;
    action: ModerationAction;
    reason: string | null;
  },
): Promise<ModerationResult> {
  const from = input.action === "hide" ? "visible" : "hidden";
  const to = input.action === "hide" ? "hidden" : "visible";

  return db.transaction(async (tx) => {
    const changed = await tx
      .update(comment)
      .set({ status: to, updatedAt: new Date() })
      .where(and(eq(comment.id, input.commentId), eq(comment.status, from)))
      .returning({ id: comment.id });

    if (changed.length === 0) return { ok: false, error: "not-found" } as const;

    await tx.insert(moderationAction).values({
      commentId: input.commentId,
      moderatorId: input.moderatorId,
      action: input.action,
      reason: input.reason,
    });

    return { ok: true } as const;
  });
}
