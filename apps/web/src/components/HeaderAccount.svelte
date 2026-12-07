<script lang="ts">
  /**
   * The account slot at the end of the nav pill.
   *
   * Every page but `/account` is prerendered and served from a CDN, so the
   * markup cannot know who is reading it. The static HTML therefore ships the
   * signed-out state as a real link, which is the honest default and the one
   * that still works with no JavaScript; the avatar replaces it once the
   * session resolves. Nothing here is a gate: it decides what a reader is
   * offered, never what they are allowed to do.
   */
  import { authClient, loadSession, type SessionUser } from "../lib/auth-client";

  let user = $state<SessionUser | null>(null);
  let open = $state(false);
  let menu = $state<HTMLDivElement | null>(null);
  let trigger = $state<HTMLButtonElement | null>(null);

  const initial = $derived(user ? user.name.slice(0, 1).toUpperCase() : "");

  $effect(() => {
    void (async () => {
      try {
        user = await loadSession();
      } catch {
        // Stays signed out. A header is the wrong place to report an error.
      }
    })();
  });

  /*
   * Closing on an outside pointerdown and on Escape, both on the window.
   * A blur handler is not enough: focus can leave for the address bar without
   * a click landing anywhere in the document, and the menu would stay open
   * over the page.
   */
  $effect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node;
      if (menu?.contains(target) || trigger?.contains(target)) return;
      open = false;
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      open = false;
      trigger?.focus();
    };

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  });

  async function signOut(): Promise<void> {
    open = false;
    await authClient.signOut();
    user = null;
  }
</script>

{#if user}
  <div class="navaccount">
    <button
      type="button"
      class="navaccount__trigger"
      bind:this={trigger}
      onclick={() => (open = !open)}
      aria-expanded={open}
      aria-haspopup="menu"
      aria-label="Your account, {user.name}"
    >
      {#if user.image}
        <img class="navaccount__avatar" src={user.image} alt="" width="24" height="24" />
      {:else}
        <span class="navaccount__avatar navaccount__avatar--letter" aria-hidden="true">
          {initial}
        </span>
      {/if}
    </button>

    {#if open}
      <div class="navaccount__menu" role="menu" bind:this={menu}>
        <p class="navaccount__name">{user.name}</p>
        <a class="navaccount__item" href="/account/" role="menuitem">Account</a>
        <a class="navaccount__item" href="/account/#saved" role="menuitem">Saved</a>
        <button
          type="button"
          class="navaccount__item navaccount__item--button"
          role="menuitem"
          onclick={() => void signOut()}
        >
          Sign out
        </button>
      </div>
    {/if}
  </div>
{:else}
  <!--
    The word on a roomy line, a figure on a narrow one. The accessible name is
    on the anchor rather than in the text, so it survives the label being
    hidden by the media query and reads the same either way.
  -->
  <a class="navaccount__signin" href="/account/" aria-label="Sign in">
    <span class="navaccount__signin-label">Sign in</span>
    <svg
      class="navaccount__signin-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8.5" r="3.75"></circle>
      <path d="M4.75 20a7.25 7.25 0 0 1 14.5 0"></path>
    </svg>
  </a>
{/if}
