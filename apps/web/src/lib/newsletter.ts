/**
 * Every outcome of the newsletter flow, and what the reader is told about it.
 *
 * Shared by the form, which shows the message in place, and by the status
 * pages a form posted without JavaScript is redirected to, so the two can
 * never say different things about the same outcome.
 *
 * None of them says whether an address is already subscribed: "sent" is the
 * answer for a new address and a known one alike.
 */
export const NEWSLETTER_MESSAGES = {
  sent: {
    title: "Check your inbox",
    body: "A confirmation link is on its way. Press it and you are subscribed.",
  },
  invalid: {
    title: "That address did not work",
    body: "Enter a full email address, like name@example.com.",
  },
  limited: {
    title: "Too many tries",
    body: "Too many signups came from here in a short time. Wait an hour and try again.",
  },
  closed: {
    title: "Not open yet",
    body: "Signups are not open yet. Follow along through the RSS feed in the meantime.",
  },
  error: {
    title: "Something went wrong",
    body: "Nothing was sent. Try again in a minute.",
  },
  confirmed: {
    title: "You are subscribed",
    body: "The next article will arrive by email. Every email has a link to unsubscribe.",
  },
  expired: {
    title: "That link has expired",
    body: "Confirmation links last two days. Sign up again from the end of any article.",
  },
} as const satisfies Record<string, { title: string; body: string }>;

export type NewsletterStatus = keyof typeof NEWSLETTER_MESSAGES;

export const NEWSLETTER_STATUSES = Object.keys(NEWSLETTER_MESSAGES) as NewsletterStatus[];

export const isNewsletterStatus = (value: unknown): value is NewsletterStatus =>
  typeof value === "string" && Object.hasOwn(NEWSLETTER_MESSAGES, value);
