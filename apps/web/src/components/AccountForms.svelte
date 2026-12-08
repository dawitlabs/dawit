<script lang="ts">
  /**
   * Sign in, sign up and password reset.
   *
   * One island with three modes rather than three pages: the fields overlap
   * almost entirely, and a reader who guessed wrong about whether they
   * already have an account should not lose what they typed to find out.
   */
  import GithubMark from "~icons/simple-icons/github";
  import GoogleMark from "~icons/logos/google-icon";
  import SaveIcon from "~icons/lucide/bookmark";
  import ReplyIcon from "~icons/lucide/message-square";
  import NotifyIcon from "~icons/lucide/bell";
  import { authClient } from "../lib/auth-client";

  type Props = {
    methods: { github: boolean; google: boolean; email: boolean };
    /** Whether reply emails can be sent; the perk is not promised otherwise. */
    hasMail: boolean;
  };
  const { methods, hasMail }: Props = $props();

  type Mode = "sign-in" | "sign-up" | "forgot";

  let mode = $state<Mode>("sign-in");
  let name = $state("");
  let email = $state("");
  let password = $state("");
  let busy = $state(false);
  let error = $state<string | null>(null);
  let sent = $state<string | null>(null);
  let opening = $state<"github" | "google" | null>(null);

  const MIN_PASSWORD = 12;

  const titles: Record<Mode, string> = {
    "sign-in": "Sign in",
    "sign-up": "Create an account",
    forgot: "Reset your password",
  };

  const ledes: Record<Mode, string> = {
    "sign-in": "Reading needs no account. An account is for keeping track of what you read and taking part in it.",
    "sign-up": "It takes one tap. There is no profile to fill in and nothing to set up afterwards.",
    forgot: "Give the address you signed up with and a reset link follows.",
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
    opening = provider;
    try {
      await authClient.signIn.social({ provider, callbackURL: "/account/" });
    } finally {
      busy = false;
      opening = null;
    }
  }
</script>

<div class="account">
  <header class="account__intro">
    <h1 class="account__title">{titles[mode]}</h1>
    <p class="account__lede">{ledes[mode]}</p>
  </header>

  {#if methods.github || methods.google}
    <div class="account__social">
      {#if methods.github}
        <button
          type="button"
          class="signin__button"
          onclick={() => void signInWith("github")}
          disabled={busy}
        >
          <span class="signin__mark" aria-hidden="true"><GithubMark /></span>
          {opening === "github" ? "Opening GitHub…" : "Continue with GitHub"}
        </button>
      {/if}
      {#if methods.google}
        <button
          type="button"
          class="signin__button"
          onclick={() => void signInWith("google")}
          disabled={busy}
        >
          <span class="signin__mark" aria-hidden="true"><GoogleMark /></span>
          {opening === "google" ? "Opening Google…" : "Continue with Google"}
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

  {#if mode !== "forgot"}
    <ul class="account__perks">
      <li class="account__perk">
        <span class="account__perk-icon" aria-hidden="true"><SaveIcon /></span>
        <span>Save an article and pick it up from this page later.</span>
      </li>
      <li class="account__perk">
        <span class="account__perk-icon" aria-hidden="true"><ReplyIcon /></span>
        <span>Read the comments and reply. Signed out you see the count only.</span>
      </li>
      {#if hasMail}
        <li class="account__perk">
          <span class="account__perk-icon" aria-hidden="true"><NotifyIcon /></span>
          <span>Hear by email when someone answers you. Off in one click.</span>
        </li>
      {/if}
    </ul>

    <p class="account__note">
      Nothing is ever posted on your behalf. What you save and what you read stay
      private to you, and the account is deletable.
      <a href="/privacy/">How your data is handled</a>
    </p>
  {/if}
</div>
