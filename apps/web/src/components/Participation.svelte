<script lang="ts">
  /**
   * Owns the session for the foot of an article, and decides what the reader
   * is offered.
   *
   * Nothing here is a security boundary. Hiding the comment box from a signed
   * out reader is a courtesy to save them typing something that would be
   * refused; the refusal itself happens in the API, which re-derives identity
   * from the cookie on every write and never trusts anything this component
   * sends. See docs/architecture/SECURITY_ARCHITECTURE.md.
   */
  import { tick } from "svelte";

  import { authClient, loadSession, type SessionUser } from "../lib/auth-client";
  import IconGithub from "~icons/simple-icons/github";
  import IconGoogle from "~icons/simple-icons/google";
  import CommentThread from "./CommentThread.svelte";
  import Reactions from "./Reactions.svelte";

  type Props = {
    articleSlug: string;
    methods: { github: boolean; google: boolean; email: boolean };
  };

  const { articleSlug, methods }: Props = $props();

  type Phase = "loading" | "ready" | "failed";

  let phase = $state<Phase>("loading");
  let user = $state<SessionUser | null>(null);
  let signingIn = $state<string | null>(null);
  let prompted = $state(false);
  let promptRegion = $state<HTMLElement | null>(null);

  const canParticipate = $derived(user !== null && user.emailVerified);

  let saved = $state(false);
  let savePending = $state(false);
  let saveError = $state(false);

  $effect(() => {
    void (async () => {
      try {
        user = await loadSession();
        phase = "ready";
      } catch {
        phase = "failed";
      }

      if (!user) return;

      /*
       * This component is `client:visible` and sits below the whole article,
       * so it hydrating is itself the evidence that the reader reached the
       * end. That makes the read marker free: no scroll listener, no
       * threshold to tune, and nothing running for a reader who bounced off
       * the first paragraph.
       */
      await Promise.all([loadSaved(), markRead()]);
    })();
  });

  async function loadSaved(): Promise<void> {
    try {
      const response = await fetch("/api/library");
      if (!response.ok) return;
      const body = (await response.json()) as { saved: { articleSlug: string }[] };
      saved = body.saved.some((entry) => entry.articleSlug === articleSlug);
    } catch {
      /*
       * Left as not-saved. The button is a convenience, so a failed read of
       * the library should not take the rest of the section down with it; the
       * next load corrects the state.
       */
    }
  }

  async function markRead(): Promise<void> {
    try {
      await fetch("/api/library", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "read", article: articleSlug }),
      });
    } catch {
      // Reading history is not worth telling a reader about when it fails.
    }
  }

  async function toggleSaved(): Promise<void> {
    if (!user) {
      void explainSignIn();
      return;
    }

    const next = !saved;
    savePending = true;
    saveError = false;

    try {
      const response = await fetch("/api/library", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "save", article: articleSlug, saved: next }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const body = (await response.json()) as { saved: boolean };
      saved = body.saved;
    } catch {
      saveError = true;
    } finally {
      savePending = false;
    }
  }

  /**
   * Called when a signed out reader presses something that needs an account.
   * The sign-in options appear only then, and focus moves to them rather than
   * only revealing them, so the reason reaches somebody using a screen reader
   * too.
   */
  async function explainSignIn(): Promise<void> {
    prompted = true;
    await tick();
    promptRegion?.focus();
  }

  async function signInWith(provider: "github" | "google"): Promise<void> {
    signingIn = provider;
    try {
      await authClient.signIn.social({
        provider,
        // Back to the article being read, not to a dashboard. The reader asked
        // to react to this page, not to go somewhere else.
        callbackURL: window.location.pathname,
      });
    } finally {
      signingIn = null;
    }
  }

  async function signOut(): Promise<void> {
    await authClient.signOut();
    user = null;
  }
</script>

<section class="participation" id="participation" aria-labelledby="participation-heading">
  <h2 class="participation__heading" id="participation-heading">Join in</h2>

  {#if phase === "loading"}
    <p class="participation__note" aria-busy="true">Checking whether you are signed in…</p>
  {:else if phase === "failed"}
    <p class="participation__note">
      Could not tell whether you are signed in, so this is read only for now.
    </p>
  {:else}
    {#if user}
      <p class="participation__who">
        Signed in as <strong>{user.name}</strong>.
        <button type="button" class="participation__retry" onclick={() => void signOut()}>
          Sign out
        </button>
      </p>

      {#if !user.emailVerified}
        <p class="participation__note participation__note--warn" role="status">
          Confirm your email address to comment. The link is in your inbox.
        </p>
      {/if}
    {/if}

    <div class="participation__controls">
      <Reactions {articleSlug} {canParticipate} onDenied={() => void explainSignIn()} />

      <button
        type="button"
        class="save-button"
        class:save-button--on={saved}
        onclick={() => void toggleSaved()}
        disabled={savePending}
        aria-pressed={user ? saved : undefined}
      >
        {savePending ? "Saving…" : saved ? "Saved" : "Save for later"}
      </button>
    </div>

    {#if saveError}
      <p class="participation__note participation__note--warn" role="alert">
        That did not save. Try again in a moment.
      </p>
    {/if}

    {#if !user && prompted}
      <div
        class="signin"
        class:signin--prompted={prompted}
        bind:this={promptRegion}
        tabindex="-1"
        role="group"
        aria-labelledby="signin-heading"
      >
        <p class="signin__heading" id="signin-heading">Sign in to like, save or comment.</p>

        <div class="signin__methods">
          {#if methods.github}
            <button
              type="button"
              class="signin__button"
              onclick={() => void signInWith("github")}
              disabled={signingIn !== null}
            >
              <IconGithub class="signin__mark" aria-hidden="true" />
              {signingIn === "github" ? "Opening GitHub…" : "Continue with GitHub"}
            </button>
          {/if}
          {#if methods.google}
            <button
              type="button"
              class="signin__button"
              onclick={() => void signInWith("google")}
              disabled={signingIn !== null}
            >
              <IconGoogle class="signin__mark" aria-hidden="true" />
              {signingIn === "google" ? "Opening Google…" : "Continue with Google"}
            </button>
          {/if}
          {#if methods.email}
            <a class="signin__button signin__button--quiet" href="/account/">
              Use an email address
            </a>
          {/if}
        </div>
      </div>
    {/if}

  {/if}

  <!-- Outside the session check: the thread is public, so it loads alongside it, not after it. -->
  <CommentThread
    {articleSlug}
    signedIn={user !== null}
    {canParticipate}
    onDenied={() => void explainSignIn()}
  />
</section>
