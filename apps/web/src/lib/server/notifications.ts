import { getCollection } from "astro:content";
import { and, eq } from "drizzle-orm";

import { site } from "../../site";
import { getDatabase } from "./db";
import { comment, user } from "./db/schema";
import { attemptEmail, hasMail, type MailOutcome } from "./mail";
import { reportError } from "./observability/errors";

async function articleTitle(slug: string): Promise<string> {
  const articles = await getCollection("articles");
  return articles.find((article) => article.id === slug)?.data.title ?? slug;
}

export type NotifyOutcome =
  | {
      status: "skipped";
      reason: "mail-disabled" | "no-parent" | "self-reply" | "opted-out" | "unverified";
    }
  | MailOutcome
  | { status: "failed" };

/**
 * Tells the author of a comment that somebody answered it.
 *
 * Deliberately never throws. A reply that was written and stored is a success
 * whether or not the notification left the building, and the alternative is a
 * reader losing what they typed because a mail provider was briefly down. The
 * outcome is returned and logged instead.
 *
 * The caller sends this only for a reply that was newly created, never for a
 * replayed submission that returned an existing comment, so a retry cannot
 * mail the same person twice.
 *
 * Reasons not to send, all checked here rather than trusted to a caller: mail
 * not configured, a parent that is gone or tombstoned, replying to yourself,
 * an author who opted out, and an unconfirmed address that was never proven
 * to belong to anyone.
 */
export async function notifyReply(input: {
  parentId: string;
  replierName: string;
  replierId: string;
  articleSlug: string;
}): Promise<NotifyOutcome> {
  try {
    const db = getDatabase();
    if (!db || !hasMail) return { status: "skipped", reason: "mail-disabled" };

    const [parent] = await db
      .select({
        authorId: comment.authorId,
        email: user.email,
        notifyOnReply: user.notifyOnReply,
        emailVerified: user.emailVerified,
      })
      .from(comment)
      .innerJoin(user, eq(comment.authorId, user.id))
      .where(and(eq(comment.id, input.parentId), eq(comment.status, "visible")));

    if (!parent) return { status: "skipped", reason: "no-parent" };
    if (parent.authorId === input.replierId) return { status: "skipped", reason: "self-reply" };
    if (!parent.notifyOnReply) return { status: "skipped", reason: "opted-out" };
    if (!parent.emailVerified) return { status: "skipped", reason: "unverified" };

    const title = await articleTitle(input.articleSlug);

    return await attemptEmail(
      {
        to: parent.email,
        subject: `${input.replierName} replied to your comment`,
        heading: "You have a reply",
        body: `${input.replierName} answered your comment on "${title}". You can turn these emails off in your account settings.`,
        action: {
          label: "Read the reply",
          url: `${site.url}/writing/${input.articleSlug}/#participation`,
        },
      },
      "reply_notification",
    );
  } catch (cause) {
    reportError(cause, { event: "notify_reply.failed" });
    return { status: "failed" };
  }
}

/** This reader's current reply-notification setting. Defaults to on. */
export async function getNotifyOnReply(userId: string): Promise<boolean> {
  const db = getDatabase();
  if (!db) return false;

  const [row] = await db
    .select({ notifyOnReply: user.notifyOnReply })
    .from(user)
    .where(eq(user.id, userId));

  return row?.notifyOnReply ?? true;
}
