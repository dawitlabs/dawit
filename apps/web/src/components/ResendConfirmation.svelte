<script lang="ts">
  /**
   * A way out of the unverified state.
   *
   * Needed because a failed send does not fail the sign-up: Better Auth
   * creates the account and returns 200 whether or not the confirmation
   * actually went out, which is the right call (losing an account because a
   * mail provider hiccuped would be worse) but leaves a reader waiting on an
   * email that may never have been sent. This is both their retry and the
   * only place the send error is ever visible to anyone but the server log.
   */
  import { authClient } from "../lib/auth-client";

  type Props = { email: string };
  const { email }: Props = $props();

  let busy = $state(false);
  let outcome = $state<{ ok: boolean; message: string } | null>(null);

  async function resend(): Promise<void> {
    busy = true;
    outcome = null;
    try {
      const { error } = await authClient.sendVerificationEmail({
        email,
        callbackURL: "/account/",
      });
      outcome = error
        ? { ok: false, message: error.message ?? "That could not be sent." }
        : { ok: true, message: "Sent. It can take a minute to arrive." };
    } catch {
      outcome = { ok: false, message: "That could not be sent." };
    } finally {
      busy = false;
    }
  }
</script>

<div class="account__resend">
  <button type="button" class="participation__retry" onclick={() => void resend()} disabled={busy}>
    {busy ? "Sending…" : "Send the confirmation again"}
  </button>
  {#if outcome}
    <p
      class={outcome.ok ? "account__sent" : "comment-form__error"}
      role={outcome.ok ? "status" : "alert"}
    >
      {outcome.message}
    </p>
  {/if}
</div>
