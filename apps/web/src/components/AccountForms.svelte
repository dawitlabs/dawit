<script lang="ts">
  /**
   * Sign in, sign up and password reset.
   *
   * One island with three modes rather than three pages: the fields overlap
   * almost entirely, and a reader who guessed wrong about whether they
   * already have an account should not lose what they typed to find out.
   */
  import IconEye from "~icons/lucide/eye";
  import IconEyeOff from "~icons/lucide/eye-off";
  import IconGithub from "~icons/simple-icons/github";
  import IconGoogle from "~icons/simple-icons/google";
  import { authClient } from "../lib/auth-client";
  import AccountWatcher from "./AccountWatcher.svelte";

  type Props = { methods: { github: boolean; google: boolean; email: boolean } };
  const { methods }: Props = $props();

  type Mode = "sign-in" | "sign-up" | "forgot";

  let mode = $state<Mode>("sign-in");
  let name = $state("");
  let email = $state("");
  let password = $state("");
  let confirmPassword = $state("");
  let revealPassword = $state(false);
  let revealConfirm = $state(false);
  let busy = $state(false);
  let gaze = $state(0);
  let covered = $state(false);
  let error = $state<string | null>(null);
  let sent = $state<string | null>(null);

  const MIN_PASSWORD = 12;

  /*
   * Only once the reader has actually typed a confirmation: flagging a
   * mismatch against an empty field accuses them of an error they are still
   * in the middle of not making.
   */
  const mismatch = $derived(
    mode === "sign-up" && confirmPassword.length > 0 && password !== confirmPassword,
  );

  /*
   * Where the caret sits in the field, as -1 to 1. Measured against a fixed
   * span rather than the value's own length: dividing by the length makes the
   * caret sit at 1 whenever it is at the end, so the eyes would jump to full
   * right on the first keystroke and never move again.
   */
  const GAZE_SPAN = 24;

  function follow(event: Event): void {
    const field = event.currentTarget as HTMLInputElement;
    const caret = field.selectionStart ?? field.value.length;
    gaze = Math.max(-1, Math.min(1, (caret / GAZE_SPAN) * 2 - 1));
  }

  function watch(secret: boolean): void {
    covered = secret;
    if (secret) gaze = 0;
  }

  const titles: Record<Mode, string> = {
    "sign-in": "Sign in",
    "sign-up": "Create an account",
    forgot: "Reset your password",
  };

  function switchTo(next: Mode): void {
    mode = next;
    error = null;
    sent = null;
    /*
     * The confirmation belongs to the sign-up form only. Carrying a stale
     * value across a mode switch would let a mismatch survive into a form
     * that never shows the field it came from.
     */
    confirmPassword = "";
    revealPassword = false;
    revealConfirm = false;
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    busy = true;
    error = null;
    sent = null;

    try {
      if (mode === "forgot") {
        const { error: failed } = await authClient.requestPasswordReset({
          email,
          redirectTo: "/account/",
        });
        if (failed) throw new Error(failed.message ?? "That did not work.");
        /*
         * Worded so it says the same thing whether or not the address has an
         * account. Confirming which addresses are registered turns this form
         * into a way to enumerate the site's readers.
         */
        sent = "If that address has an account, a reset link is on its way.";
        return;
      }

      if (mode === "sign-up") {
        if (password !== confirmPassword) {
          error = "Those passwords do not match.";
          return;
        }
        const { error: failed } = await authClient.signUp.email({ name, email, password });
        if (failed) throw new Error(failed.message ?? "That did not work.");
        sent = "Account created. Check your email for the confirmation link.";
        return;
      }

      const { error: failed } = await authClient.signIn.email({ email, password });
      if (failed) throw new Error(failed.message ?? "Those details were not accepted.");
      window.location.reload();
    } catch (caught) {
      error = caught instanceof Error ? caught.message : "That did not work.";
    } finally {
      busy = false;
    }
  }

  async function signInWith(provider: "github" | "google"): Promise<void> {
    busy = true;
    try {
      await authClient.signIn.social({ provider, callbackURL: "/account/" });
    } finally {
      busy = false;
    }
  }
</script>

<div class="account">
  <AccountWatcher {gaze} {covered} />
  <h1 class="account__title">{titles[mode]}</h1>

  {#if methods.github || methods.google}
    <div class="signin__methods account__social">
      {#if methods.github}
        <button type="button" class="signin__button" onclick={() => void signInWith("github")} disabled={busy}>
          <IconGithub class="signin__mark" aria-hidden="true" />
          Continue with GitHub
        </button>
      {/if}
      {#if methods.google}
        <button type="button" class="signin__button" onclick={() => void signInWith("google")} disabled={busy}>
          <IconGoogle class="signin__mark" aria-hidden="true" />
          Continue with Google
        </button>
      {/if}
    </div>

    {#if methods.email}
      <p class="account__or">or</p>
    {/if}
  {/if}

  {#if methods.email}
    <form class="account__form" onsubmit={submit}>
      {#if mode === "sign-up"}
        <div class="account__field">
          <label class="comment-form__label" for="account-name">Name</label>
          <input
            id="account-name"
            class="account__input"
            type="text"
            bind:value={name}
            required
            autocomplete="name"
            maxlength="80"
          oninput={follow}
          onkeyup={follow}
          onclick={follow}
          onfocus={() => watch(false)}
          />
          <p class="account__hint">Shown beside anything you post.</p>
        </div>
      {/if}

      <div class="account__field">
        <label class="comment-form__label" for="account-email">Email</label>
        <input
          id="account-email"
          class="account__input"
          type="email"
          bind:value={email}
          required
          autocomplete="email"
          oninput={follow}
          onkeyup={follow}
          onclick={follow}
          onfocus={() => watch(false)}
        />
      </div>

      {#if mode !== "forgot"}
        <div class="account__field">
          <label class="comment-form__label" for="account-password">Password</label>
          <div class="account__secret">
            <input
              id="account-password"
              class="account__input account__input--secret"
              type={revealPassword ? "text" : "password"}
              bind:value={password}
              required
              minlength={mode === "sign-up" ? MIN_PASSWORD : undefined}
              autocomplete={mode === "sign-up" ? "new-password" : "current-password"}
              aria-describedby={mode === "sign-up" ? "password-hint" : undefined}
              onfocus={() => watch(true)}
              onblur={() => watch(false)}
            />
            <button
              type="button"
              class="account__reveal"
              onclick={() => (revealPassword = !revealPassword)}
              aria-pressed={revealPassword}
              aria-label={revealPassword ? "Hide password" : "Show password"}
            >
              {#if revealPassword}
                <IconEyeOff aria-hidden="true" />
              {:else}
                <IconEye aria-hidden="true" />
              {/if}
            </button>
          </div>
          {#if mode === "sign-up"}
            <p class="account__hint" id="password-hint">
              At least {MIN_PASSWORD} characters. Checked against known breached
              passwords, which never leaves your browser as plain text.
            </p>
          {/if}
        </div>

        {#if mode === "sign-up"}
          <div class="account__field">
            <label class="comment-form__label" for="account-confirm">Confirm password</label>
            <div class="account__secret">
              <input
                id="account-confirm"
                class="account__input account__input--secret"
                type={revealConfirm ? "text" : "password"}
                bind:value={confirmPassword}
                required
                minlength={MIN_PASSWORD}
                autocomplete="new-password"
                aria-describedby={mismatch ? "confirm-error" : undefined}
                aria-invalid={mismatch ? "true" : undefined}
              onfocus={() => watch(true)}
              onblur={() => watch(false)}
              />
              <button
                type="button"
                class="account__reveal"
                onclick={() => (revealConfirm = !revealConfirm)}
                aria-pressed={revealConfirm}
                aria-label={revealConfirm ? "Hide password" : "Show password"}
              >
                {#if revealConfirm}
                  <IconEyeOff aria-hidden="true" />
                {:else}
                  <IconEye aria-hidden="true" />
                {/if}
              </button>
            </div>
            {#if mismatch}
              <p class="comment-form__error" id="confirm-error">
                Those passwords do not match.
              </p>
            {/if}
          </div>
        {/if}
      {/if}

      <button type="submit" class="comment-form__submit account__submit" disabled={busy}>
        {busy ? "Working…" : titles[mode]}
      </button>

      {#if error}
        <p class="comment-form__error" role="alert">{error}</p>
      {/if}
      {#if sent}
        <p class="account__sent" role="status">{sent}</p>
      {/if}
    </form>

    <div class="account__switch">
      {#if mode === "sign-in"}
        <button type="button" class="participation__retry" onclick={() => switchTo("sign-up")}>
          Create an account
        </button>
        <button type="button" class="participation__retry" onclick={() => switchTo("forgot")}>
          Forgotten your password?
        </button>
      {:else}
        <button type="button" class="participation__retry" onclick={() => switchTo("sign-in")}>
          Back to signing in
        </button>
      {/if}
    </div>
  {/if}
</div>
