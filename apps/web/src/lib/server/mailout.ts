import { RESEND_API_KEY, RESEND_AUDIENCE_ID } from "astro:env/server";
import { eq } from "drizzle-orm";
import { Resend } from "resend";

import { isIndexable, site } from "../../site";
import { articleHref, publishedArticles, type Article } from "../articles";
import { UNSUBSCRIBE_PLACEHOLDER, articleEmail, broadcastName, findSend } from "./article-email";
import { getDatabase } from "./db";
import { rateLimit } from "./db/schema";
import { MAIL_FROM } from "./mail";
import { isNewsletterOpen, isOverLimit } from "./newsletter";

/**
 * Sending an article to the newsletter's readers.
 *
 * Resend's own list of broadcasts is the record of what went out, so there is
 * no second one to disagree with it. A send is claimed in the database first,
 * because that list cannot stop two presses that arrive together.
 */

/** Links in the email name this site, so a local or preview build must not reach real readers. */
export const canMailReaders = isNewsletterOpen && isIndexable;

const CLAIM = { max: 1, windowMs: 10 * 60 * 1000 };

export type MailoutStatus = "sent" | "already" | "busy" | "empty" | "closed" | "error";

const log = (event: string, fields: Record<string, string>): void => {
  // eslint-disable-next-line no-console -- stdout is the only log sink a Vercel function has
  console.error(JSON.stringify({ event, ...fields }));
};

type Page<T> =
  | { data: { data: T[]; has_more: boolean }; error: null }
  | { data: null; error: { name: string } };

async function everyPage<T extends { id: string }>(
  read: (cursor: { limit: number; after?: string }) => Promise<Page<T>>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const after = rows.at(-1)?.id;
    const page = await read({ limit: 100, ...(after ? { after } : {}) });
    if (page.error) throw new Error(`Resend refused a list: ${page.error.name}`);
    rows.push(...page.data.data);
    if (!page.data.has_more || page.data.data.length === 0) return rows;
  }
}

export async function findArticle(slug: string): Promise<Article | undefined> {
  return (await publishedArticles()).find((article) => article.id === slug && !article.data.draft);
}

/** How many readers would get it, and when it already went out. Throws when Resend does not answer. */
export async function readMailout(
  slug: string,
): Promise<{ recipients: number; sentAt: string | null }> {
  if (!RESEND_AUDIENCE_ID) return { recipients: 0, sentAt: null };
  const segmentId = RESEND_AUDIENCE_ID;
  const resend = new Resend(RESEND_API_KEY);

  const [contacts, broadcasts] = await Promise.all([
    everyPage((cursor) => resend.contacts.list({ ...cursor, segmentId })),
    everyPage((cursor) => resend.broadcasts.list(cursor)),
  ]);

  return {
    recipients: contacts.filter((contact) => !contact.unsubscribed).length,
    sentAt: findSend(broadcasts, { slug, segmentId }),
  };
}

export function renderMailout(
  article: Article,
  unsubscribeUrl: string = UNSUBSCRIBE_PLACEHOLDER,
): { html: string; text: string } {
  return articleEmail({
    title: article.data.title,
    description: article.data.description,
    url: new URL(articleHref(article), site.url).href,
    siteName: site.name,
    unsubscribeUrl,
  });
}

/** The same email, to the owner alone. Its unsubscribe link has nobody to remove, so it opens the site. */
export async function sendTest(article: Article, to: string): Promise<boolean> {
  const { error } = await new Resend(RESEND_API_KEY).emails.send({
    from: MAIL_FROM,
    to,
    replyTo: site.author.contact,
    subject: `[Test] ${article.data.title}`,
    ...renderMailout(article, site.url),
  });
  if (error) log("mailout.test_failed", { error: error.name });
  return !error;
}

export async function sendToReaders(article: Article): Promise<MailoutStatus> {
  const db = getDatabase();
  if (!canMailReaders || !RESEND_AUDIENCE_ID || !db) return "closed";

  const { recipients, sentAt } = await readMailout(article.id);
  if (sentAt) return "already";
  if (recipients === 0) return "empty";

  const claim = `newsletter:send:${article.id}`;
  if (await isOverLimit(claim, CLAIM)) return "busy";

  const { error } = await new Resend(RESEND_API_KEY).broadcasts.create({
    name: broadcastName(article.id),
    segmentId: RESEND_AUDIENCE_ID,
    from: MAIL_FROM,
    replyTo: site.author.contact,
    subject: article.data.title,
    ...renderMailout(article),
    send: true,
  });
  if (!error) return "sent";

  log("mailout.send_failed", { error: error.name, article: article.id });
  /* Only a refusal proves nothing went out. After a timeout it may have, so the claim stands. */
  if (error.statusCode !== null && error.statusCode < 500) {
    await db.delete(rateLimit).where(eq(rateLimit.key, claim));
  }
  return "error";
}
