<script lang="ts">
  /**
   * Primary navigation for a phone, in the half of the screen a thumb reaches.
   *
   * The static HTML ships the signed-out account tab, which is the honest
   * default and the one that works with no JavaScript; the avatar replaces it
   * once the session resolves. Nothing here is a gate: it decides what a
   * reader is offered, never what they are allowed to do.
   */
  import HomeIcon from "~icons/lucide/house";
  import WritingIcon from "~icons/lucide/book-open";
  import SearchIcon from "~icons/lucide/search";
  import AboutIcon from "~icons/lucide/user";
  import AccountIcon from "~icons/lucide/circle-user";
  import { loadSession, type SessionUser } from "../lib/auth-client";

  type Props = { currentPath: string; accountsEnabled: boolean };
  const { currentPath, accountsEnabled }: Props = $props();

  let user = $state<SessionUser | null>(null);

  const initial = $derived(user ? user.name.slice(0, 1).toUpperCase() : "");
  /* A tab label has one line to work with, so the given name rather than all of it. */
  const shortName = $derived(user ? (user.name.split(" ")[0] ?? "Account") : "");

  $effect(() => {
    if (!accountsEnabled) return;
    void (async () => {
      try {
        user = await loadSession();
      } catch {
        // Stays signed out. A navigation bar is the wrong place to report an error.
      }
    })();
  });

  const isCurrent = (href: string): boolean =>
    href === "/" ? currentPath === "/" : currentPath === href || currentPath.startsWith(`${href}/`);
</script>

<nav class="tabbar" aria-label="Primary">
  <a class="tabbar__tab" href="/" aria-current={isCurrent("/") ? "page" : undefined}>
    <span class="tabbar__icon" aria-hidden="true"><HomeIcon /></span>
    <span class="tabbar__label">Home</span>
  </a>

  <a class="tabbar__tab" href="/writing" aria-current={isCurrent("/writing") ? "page" : undefined}>
    <span class="tabbar__icon" aria-hidden="true"><WritingIcon /></span>
    <span class="tabbar__label">Writing</span>
  </a>

  <button type="button" class="tabbar__tab" data-search-trigger aria-label="Search writing">
    <span class="tabbar__icon" aria-hidden="true"><SearchIcon /></span>
    <span class="tabbar__label">Search</span>
  </button>

  <a class="tabbar__tab" href="/about" aria-current={isCurrent("/about") ? "page" : undefined}>
    <span class="tabbar__icon" aria-hidden="true"><AboutIcon /></span>
    <span class="tabbar__label">About</span>
  </a>

  {#if accountsEnabled}
    <a
      class="tabbar__tab"
      href="/account/"
      aria-current={isCurrent("/account") ? "page" : undefined}
    >
      {#if user}
        <span class="tabbar__avatar" aria-hidden="true">{initial}</span>
        <span class="tabbar__label">{shortName}</span>
      {:else}
        <span class="tabbar__icon" aria-hidden="true"><AccountIcon /></span>
        <span class="tabbar__label">Sign in</span>
      {/if}
    </a>
  {/if}
</nav>
