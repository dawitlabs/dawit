import { MAIL_FROM_ADDRESS, RESEND_API_KEY } from "astro:env/server";
import { Resend } from "resend";
import { z } from "zod";

import { site } from "../../site";
import { log } from "./observability/log";

const escape = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * What the server knows about mail, in the order it can know it.
 *
 * - `disabled`: neither value is set. Nothing mail-dependent is offered.
 * - `misconfigured`: something is set but it cannot work (one value missing,
 *   a sender that is not an address, a key that is not a Resend key). Treated
 *   as disabled, and logged once so the mistake is visible.
 * - `configured`: both values are present and well formed. Whether the
 *   provider is reachable, accepts a message, or delivers it is only learned
 *   per send; see `MailOutcome`.
 */
export type MailCapability = "disabled" | "misconfigured" | "configured";

const resendKey = z.string().regex(/^re_[A-Za-z0-9_]{8,}$/);
const sender = z.email();

export function mailCapabilityFor(
  key: string | undefined,
  from: string | undefined,
): MailCapability {
  if (!key && !from) return "disabled";
  return resendKey.safeParse(key).success && sender.safeParse(from).success
    ? "configured"
    : "misconfigured";
}

function readCapability(): MailCapability {
  const capability = mailCapabilityFor(RESEND_API_KEY, MAIL_FROM_ADDRESS);
  if (capability === "misconfigured") {
    // Which part is wrong, never the values themselves.
    log("warn", "mail.misconfigured", {
      keyPresent: Boolean(RESEND_API_KEY),
      keyWellFormed: resendKey.safeParse(RESEND_API_KEY).success,
      senderPresent: Boolean(MAIL_FROM_ADDRESS),
      senderWellFormed: sender.safeParse(MAIL_FROM_ADDRESS).success,
    });
  }
  return capability;
}

const mailCapability: MailCapability = readCapability();

/**
 * Whether account mail can be attempted at all. Read by every surface that
 * would promise an email: the sign-in methods, the reply-notification
 * setting and the account page's description of what an account gives you.
 */
export const hasMail = mailCapability === "configured";

/**
 * The result of one send. `accepted` means Resend took the message and gave
 * it an id; it does not mean it arrived. Delivery, bounce and complaint are
 * only known from Resend's webhooks, which this site does not consume yet, so
 * nothing here or in the UI claims delivery.
 */
export type MailOutcome =
  | { status: "disabled" }
  | { status: "accepted"; id: string }
  | { status: "rejected"; reason: string }
  | { status: "failed" };

type AccountEmail = {
  to: string;
  subject: string;
  heading: string;
  body: string;
  action: { label: string; url: string };
};

export type MailTransport = (message: {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
}) => Promise<{ id: string } | { error: string; message?: string }>;

const resendTransport: MailTransport = async (message) => {
  const result = await new Resend(RESEND_API_KEY).emails.send(message);
  if (result.error) return { error: result.error.name, message: result.error.message };
  return { id: result.data?.id ?? "unknown" };
};

let transport: MailTransport = resendTransport;

/** Test seam: replace the provider. Returns the restore function. */
export function setMailTransport(next: MailTransport): () => void {
  transport = next;
  return () => {
    transport = resendTransport;
  };
}

/*
 * Stated, not derived. This was `noreply@<hostname of site.url>`, which is
 * wrong in both directions: locally the site URL is http://localhost:4321, so
 * the sender came out as `noreply@localhost` and every send was refused, and
 * in production it names whichever domain the site is served from whether or
 * not that domain is a verified sending identity. The sending identity and the
 * address people read the site at are two separate facts.
 */
const FROM = `${site.name} <${MAIL_FROM_ADDRESS}>`;

/**
 * Plain HTML and a plain text part, built here rather than through a template
 * library. These are short transactional messages with one link each, and a
 * mail client's CSS support is narrow enough that inline styles on a table are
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
 * Attempts one transactional email and reports what happened.
 *
 * Never throws; the caller decides what an outcome means. The recipient is
 * never logged: it is an email address and this lands in a log aggregator.
 */
export async function attemptEmail(email: AccountEmail, kind: string): Promise<MailOutcome> {
  if (!hasMail) {
    log("info", "mail.skipped", { kind, capability: mailCapability });
    return { status: "disabled" };
  }

  log("info", "mail.attempted", { kind });
  try {
    const result = await transport({
      from: FROM,
      to: email.to,
      subject: email.subject,
      ...render(email),
    });
    if ("error" in result) {
      /*
       * Resend's message is logged with its name because the name is coarse:
       * `validation_error` covers both a bad key and an unverified domain, and
       * only the message says which. It passes through the redactor like
       * every field, so an address in it is replaced.
       */
      log("warn", "mail.rejected", { kind, reason: result.error, detail: result.message ?? null });
      return { status: "rejected", reason: result.error };
    }
    log("info", "mail.accepted", { kind, providerId: result.id });
    return { status: "accepted", id: result.id };
  } catch {
    log("error", "mail.provider_unreachable", { kind });
    return { status: "failed" };
  }
}

/**
 * Sends one account email (verification, password reset), throwing when it
 * was not accepted.
 *
 * These flows exist so that the message arrives, and Better Auth reports a
 * thrown sender as a failed request rather than as a success the reader would
 * wait on.
 */
export async function sendAccountEmail(email: AccountEmail, kind: string): Promise<void> {
  const outcome = await attemptEmail(email, kind);
  if (outcome.status !== "accepted") {
    throw new Error(`Account email not accepted: ${outcome.status}`);
  }
}
