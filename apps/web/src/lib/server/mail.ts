import { MAIL_FROM_ADDRESS, RESEND_API_KEY } from "astro:env/server";
import { Resend } from "resend";

import { site } from "../../site";

const escape = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Whether account email can be sent at all. Read by the sign-in surfaces.
 *
 * Both values, not just the key. A key with no sender cannot send, so treating
 * the key alone as "mail works" advertises email sign-in that fails at the
 * first message.
 */
export const hasMail = Boolean(RESEND_API_KEY && MAIL_FROM_ADDRESS);

type AccountEmail = {
  to: string;
  subject: string;
  heading: string;
  body: string;
  action: { label: string; url: string };
};

/*
 * Stated, not derived. This was `noreply@<hostname of site.url>`, which is
 * wrong in both directions: locally the site URL is http://localhost:4321, so
 * the sender came out as `noreply@localhost` and every send was refused, and
 * in production it names whichever domain the site is served from whether or
 * not that domain is a verified sending identity. The sending identity and the
 * address people read the site at are two separate facts.
 */
export const MAIL_FROM = `${site.name} <${MAIL_FROM_ADDRESS}>`;

/**
 * Plain HTML and a plain text part, built here rather than through a template
 * library. These are two transactional messages with one link each, and a mail
 * client's CSS support is narrow enough that inline styles on a table are
 * still the only thing that renders the same everywhere.
 */
function render(email: AccountEmail): { html: string; text: string } {
  const html = `<!doctype html>
<html lang="en"><body style="margin:0;padding:24px;background:#fafafa;font:16px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#13171d">
<table role="presentation" style="max-width:480px;margin:0 auto;border-collapse:collapse"><tr><td>
<h1 style="margin:0 0 16px;font-size:20px;font-weight:600">${escape(email.heading)}</h1>
<p style="margin:0 0 24px">${escape(email.body)}</p>
<p style="margin:0 0 24px"><a href="${encodeURI(email.action.url)}" style="display:inline-block;padding:12px 20px;background:#13171d;color:#fafafa;text-decoration:none;border-radius:8px">${escape(email.action.label)}</a></p>
<p style="margin:0;font-size:14px;color:#5c636e">If the button does not work, paste this into your browser:<br><span style="word-break:break-all">${escape(email.action.url)}</span></p>
</td></tr></table></body></html>`;

  const text = `${email.heading}\n\n${email.body}\n\n${email.action.label}: ${email.action.url}\n`;

  return { html, text };
}

/**
 * Sends one transactional account email.
 *
 * Throws when mail is not configured, rather than resolving quietly: the
 * caller is a verification or reset flow whose whole purpose is that the
 * message arrives, and a silent success there leaves a reader waiting for an
 * email that was never sent.
 */
export async function sendAccountEmail(email: AccountEmail): Promise<void> {
  if (!hasMail) {
    throw new Error(
      "Cannot send account email: RESEND_API_KEY and MAIL_FROM_ADDRESS must both be set",
    );
  }

  const { html, text } = render(email);
  const result = await new Resend(RESEND_API_KEY).emails.send({
    from: MAIL_FROM,
    to: email.to,
    subject: email.subject,
    html,
    text,
  });

  if (result.error) {
    /*
     * Logged as well as thrown. Better Auth returns 200 from a sign-up whose
     * verification email failed, so without this a reader is told to check an
     * inbox nothing was sent to and the only trace is a 500 from the resend
     * action with an empty body. Resend names the cause, and that name is the
     * difference between a wrong key, an unverified domain and a rejected
     * recipient.
     *
     * The recipient is deliberately absent, here and in the thrown message. It
     * is an email address and this lands in a log aggregator.
     */
    // eslint-disable-next-line no-console -- stdout is the only log sink a Vercel function has
    console.error(
      JSON.stringify({
        event: "mail.send_failed",
        error: result.error.name,
        message: result.error.message,
      }),
    );

    throw new Error(`Account email rejected by provider: ${result.error.message}`);
  }
}
