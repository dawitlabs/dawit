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
  import { authClient, loadSession, type SessionUser } from "../lib/auth-client";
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

  $effect(() => {
    void (async () => {
      try {
        user = await loadSession();
        phase = "ready";
      } catch {
        phase = "failed";
      }
    })();
  });

  /**
   * Called when a signed out reader presses something that needs an account.
   * Moves focus to the explanation rather than only revealing it, so the
   * reason reaches somebody using a screen reader too.
   */
  function explainSignIn(): void {
    prompted = true;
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

<section class="participation" aria-labelledby="participation-heading">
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

    <Reactions {articleSlug} {canParticipate} onDenied={explainSignIn} />

    {#if !user}
      <div
        class="signin"
        class:signin--prompted={prompted}
        bind:this={promptRegion}
        tabindex="-1"
        role="group"
        aria-labelledby="signin-heading"
      >
        <p class="signin__heading" id="signin-heading">
          Reading needs no account. Taking part does.
        </p>

        <div class="signin__methods">
          {#if methods.github}
            <button
              type="button"
              class="signin__button"
              onclick={() => void signInWith("github")}
              disabled={signingIn !== null}
            >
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

    <CommentThread {articleSlug} {canParticipate} onDenied={explainSignIn} />
  {/if}
</section>
