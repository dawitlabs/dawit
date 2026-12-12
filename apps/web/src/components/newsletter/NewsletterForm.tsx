import { useRef, useState } from "react";

import { useIslandMounted } from "../../lib/island";
import {
  NEWSLETTER_MESSAGES,
  isNewsletterStatus,
  type NewsletterStatus,
} from "../../lib/newsletter";
import { GlassActionButton } from "../liquid-glass/glass-action-button";
import { GlassInput } from "../liquid-glass/glass-input";

/**
 * The signup form, as a real form first: with JavaScript off it posts to the
 * endpoint and the reader is redirected to a page with the outcome. Hydrated,
 * the button's action posts the same fields and the outcome shows in place.
 */
export default function NewsletterForm() {
  const form = useRef<HTMLFormElement>(null);
  const isMounted = useIslandMounted(form);
  const [status, setStatus] = useState<NewsletterStatus | null>(null);

  if (!isMounted) return null;

  /*
   * Runs on the button's click, which comes before the browser validates the
   * form. An invalid address is refused here, and the submit that follows
   * shows the browser's own message and shakes the field.
   */
  const subscribe = async (): Promise<void> => {
    const element = form.current;
    if (element === null) return;
    if (!element.checkValidity()) {
      setStatus("invalid");
      throw new Error("invalid");
    }

    setStatus(null);
    let next: NewsletterStatus = "error";
    try {
      const response = await fetch(element.action, {
        method: "POST",
        body: new FormData(element),
        headers: { accept: "application/json" },
      });
      const body: unknown = await response.json();
      if (typeof body === "object" && body !== null && "status" in body) {
        if (isNewsletterStatus(body.status)) next = body.status;
      }
    } catch {
      /* Offline, or an answer that is not JSON: reported as "error" below. */
    }

    setStatus(next);
    if (next !== "sent") throw new Error(next);
  };

  return (
    <form
      ref={form}
      className="Newsletter-form"
      method="post"
      action="/api/newsletter"
      onSubmit={(event) => event.preventDefault()}
    >
      <label className="Newsletter-label" htmlFor="newsletter-email">
        Email address
      </label>
      <div className="Newsletter-row">
        <GlassInput
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="name@example.com"
          clearLabel="Clear email address"
          className="w-full"
        />
        <GlassActionButton
          type="submit"
          material="tinted"
          className="bg-[color:var(--glass-accent)] text-white"
          onAction={subscribe}
          pendingLabel="Sending"
          successLabel="Sent"
          errorLabel="Try again"
        >
          Subscribe
        </GlassActionButton>
      </div>
      <div className="Newsletter-trap" aria-hidden="true">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="Newsletter-status" aria-live="polite">
        {status === null ? "" : NEWSLETTER_MESSAGES[status].body}
      </p>
    </form>
  );
}
