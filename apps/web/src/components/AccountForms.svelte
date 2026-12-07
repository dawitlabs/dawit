<script lang="ts">
  /**
   * Sign in, sign up and password reset.
   *
   * One island with three modes rather than three pages: the fields overlap
   * almost entirely, and a reader who guessed wrong about whether they
   * already have an account should not lose what they typed to find out.
   */
  import { authClient } from "../lib/auth-client";

  type Props = { methods: { github: boolean; google: boolean; email: boolean } };
  const { methods }: Props = $props();

  type Mode = "sign-in" | "sign-up" | "forgot";

  let mode = $state<Mode>("sign-in");
  let name = $state("");
  let email = $state("");
  let password = $state("");
  let busy = $state(false);
  let error = $state<string | null>(null);
  let sent = $state<string | null>(null);

  const MIN_PASSWORD = 12;

  const titles: Record<Mode, string> = {
    "sign-in": "Sign in",
    "sign-up": "Create an account",
    forgot: "Reset your password",
  };

  function switchTo(next: Mode): void {
    mode = next;
    error = null;
    sent = null;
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
  <h1 class="account__title">{titles[mode]}</h1>

  {#if methods.github || methods.google}
    <div class="signin__methods account__social">
      {#if methods.github}
        <button type="button" class="signin__button" onclick={() => void signInWith("github")} disabled={busy}>
          Continue with GitHub
        </button>
      {/if}
      {#if methods.google}
        <button type="button" class="signin__button" onclick={() => void signInWith("google")} disabled={busy}>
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
        />
      </div>

      {#if mode !== "forgot"}
        <div class="account__field">
          <label class="comment-form__label" for="account-password">Password</label>
          <input
            id="account-password"
            class="account__input"
            type="password"
            bind:value={password}
            required
            minlength={mode === "sign-up" ? MIN_PASSWORD : undefined}
            autocomplete={mode === "sign-up" ? "new-password" : "current-password"}
            aria-describedby={mode === "sign-up" ? "password-hint" : undefined}
          />
          {#if mode === "sign-up"}
            <p class="account__hint" id="password-hint">
              At least {MIN_PASSWORD} characters. Checked against known breached
              passwords, which never leaves your browser as plain text.
            </p>
          {/if}
        </div>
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
