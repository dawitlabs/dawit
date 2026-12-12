/**
 * The email that announces an article, and the rule for whether it already
 * went out. Pure, so both can be tested without Resend or the environment.
 */

const escapeHtml = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Resend swaps this for each reader's own link, in a broadcast only. */
export const UNSUBSCRIBE_PLACEHOLDER = "{{{RESEND_UNSUBSCRIBE_URL}}}";

type ArticleEmail = {
  title: string;
  description: string;
  url: string;
  siteName: string;
  unsubscribeUrl: string;
};

/** Inline styles on a table, because that is what mail clients agree on. */
export function articleEmail(email: ArticleEmail): { html: string; text: string } {
  const title = escapeHtml(email.title);
  const description = escapeHtml(email.description);
  const url = escapeHtml(email.url);
  const siteName = escapeHtml(email.siteName);

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:32px 16px;background:#F8F5F0;font:16px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#211A16">
<div style="display:none;max-height:0;overflow:hidden">${description}</div>
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;border-collapse:separate;background:#FFFDF9;border:1px solid #E5DDD4;border-radius:16px"><tr><td style="padding:32px">
<p style="margin:0 0 12px;font-size:14px;color:#706259">New on ${siteName}</p>
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;font-weight:700">${title}</h1>
<p style="margin:0 0 28px;color:#706259">${description}</p>
<p style="margin:0"><a href="${url}" style="display:inline-block;padding:12px 22px;background:#C2410C;color:#FFFDF9;text-decoration:none;border-radius:999px;font-weight:600">Read the article</a></p>
</td></tr></table>
<p style="max-width:560px;margin:20px auto 0;text-align:center;font-size:13px;color:#706259">You get this because you subscribed on ${siteName}. <a href="${email.unsubscribeUrl}" style="color:#706259">Unsubscribe</a></p>
</body></html>`;

  const text = `New on ${email.siteName}

${email.title}

${email.description}

Read the article: ${email.url}

You get this because you subscribed on ${email.siteName}.
Unsubscribe: ${email.unsubscribeUrl}
`;

  return { html, text };
}

/** The broadcast's name in Resend, which is the record of what has been sent. */
export const broadcastName = (slug: string): string => `article:${slug}`;

type SentBroadcast = {
  name: string;
  status: string;
  segment_id: string | null;
  audience_id: string | null;
  created_at: string;
  sent_at: string | null;
};

/** When this article went to this list, or null. A draft in Resend has reached nobody. */
export function findSend(
  broadcasts: readonly SentBroadcast[],
  { slug, segmentId }: { slug: string; segmentId: string },
): string | null {
  const match = broadcasts.find(
    (broadcast) =>
      broadcast.name === broadcastName(slug) &&
      broadcast.status !== "draft" &&
      (broadcast.segment_id === segmentId || broadcast.audience_id === segmentId),
  );
  return match ? (match.sent_at ?? match.created_at) : null;
}
