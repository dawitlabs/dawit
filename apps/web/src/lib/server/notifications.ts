import { getCollection } from "astro:content";
import { eq } from "drizzle-orm";

import { site } from "../../site";
import { getDatabase } from "./db";
import { comment, user } from "./db/schema";
import { hasMail, sendAccountEmail } from "./mail";

async function articleTitle(slug: string): Promise<string> {
  const articles = await getCollection("articles");
  return articles.find((article) => article.id === slug)?.data.title ?? slug;
}

/**
 * Tells the author of a comment that somebody answered it.
 *
 * Deliberately never throws. A reply that was written and stored is a success
 * whether or not the notification left the building, and the alternative is a
 * reader losing what they typed because a mail provider was briefly down. The
 * failure is logged instead, which is the same trade the verification email
 * makes at sign-up.
 *
 * Four reasons not to send, all checked here rather than trusted to a caller:
 * replying to yourself, an author who opted out, an unconfirmed address that
 * was never proven to belong to anyone, and mail not being configured at all.
 */
export async function notifyReply(input: {
  parentId: string;
  replierId: string;
  articleSlug: string;
}): Promise<void> {
  try {
    const db = getDatabase();
    if (!db || !hasMail) return;

    const [parent] = await db
      .select({
        authorId: comment.authorId,
        email: user.email,
        name: user.name,
        notifyOnReply: user.notifyOnReply,
        emailVerified: user.emailVerified,
      })
      .from(comment)
      .innerJoin(user, eq(comment.authorId, user.id))
      .where(eq(comment.id, input.parentId));

    if (!parent) return;
    if (parent.authorId === input.replierId) return;
    if (!parent.notifyOnReply) return;
    if (!parent.emailVerified) return;

    const title = await articleTitle(input.articleSlug);

    await sendAccountEmail({
      to: parent.email,
      /* No reader-chosen name here: it would be any text a stranger typed, sent from this domain. */
      subject: "New reply to your comment",
      heading: "You have a reply",
      body: `Someone answered your comment on "${title}". You can turn these emails off in your account settings.`,
      action: {
        label: "Read the reply",
        url: `${site.url}/writing/${input.articleSlug}/#participation`,
      },
    });
  } catch (cause) {
    // eslint-disable-next-line no-console -- stdout is the only log sink a Vercel function has
    console.error(
      JSON.stringify({
        event: "notify_reply.failed",
        parentId: input.parentId,
        message: cause instanceof Error ? cause.message : "unknown",
      }),
    );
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
