<script lang="ts">
  import { untrack } from "svelte";
  import IconMail from "~icons/lucide/mail";
  import IconSend from "~icons/lucide/send";

  /**
   * The two sends for one article: a test to the owner, and the real one.
   *
   * The real one asks first and can be pressed once. The server refuses a
   * second send whatever this component believes.
   */
  type Props = {
    slug: string;
    title: string;
    recipients: number;
    isSent: boolean;
    canSend: boolean;
  };

  const { slug, title, recipients, isSent, canSend }: Props = $props();

  const MESSAGES: Record<string, string> = {
    already: "This article has already been emailed. Nothing was sent.",
    busy: "A send for this article just started. Wait ten minutes, then reload.",
    empty: "Nobody is subscribed yet. Nothing was sent.",
    closed: "Sending only works on the live site. Nothing was sent.",
  };
  const FAILED = "That did not go through. Check Resend before you try again.";

  let pending = $state<"me" | "readers" | null>(null);
  let done = $state(untrack(() => isSent));
  let notice = $state("");
  let error = $state("");

  const people = $derived(`${recipients} ${recipients === 1 ? "subscriber" : "subscribers"}`);

  async function send(to: "me" | "readers"): Promise<void> {
    if (
      to === "readers" &&
      !confirm(`Email “${title}” to ${people} now?\n\nThis cannot be undone.`)
    ) {
      return;
    }

    pending = to;
    notice = "";
    error = "";
    try {
      const response = await fetch("/api/admin/mailout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, to }),
      });
      const { status }: { status: string } = await response.json();
      if (status !== "sent") {
        error = MESSAGES[status] ?? FAILED;
        return;
      }
      if (to === "readers") done = true;
      notice = to === "me" ? "Test sent. Check your inbox." : `On its way to ${people}.`;
    } catch {
      error = FAILED;
    } finally {
      pending = null;
    }
  }
</script>

<div class="Composer-actions">
  <button
    class="StudioButton"
    type="button"
    disabled={pending !== null}
    onclick={() => send("me")}
  >
    <IconMail aria-hidden="true" />
    {pending === "me" ? "Sending…" : "Send me a test"}
  </button>
  <button
    class="StudioButton"
    data-variant="primary"
    type="button"
    disabled={pending !== null || done || !canSend || recipients === 0}
    onclick={() => send("readers")}
  >
    <IconSend aria-hidden="true" />
    {pending === "readers" ? "Sending…" : done ? "Already sent" : `Send to ${people}`}
  </button>
</div>

<p class="Composer-saved" role="status">{notice}</p>
<p class="StudioError" role="alert">{error}</p>
