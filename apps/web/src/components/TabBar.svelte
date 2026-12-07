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
  let bar = $state<HTMLElement | null>(null);

  /*
   * Reading down tucks the bar away and any upward scroll brings it back, so
   * a long article gets its full height without losing the navigation. It
   * never hides while focus is inside it, near the top, or at the very end of
   * the page, where the footer would otherwise sit under nothing.
   */
  $effect(() => {
    if (!bar) return;
    const nav = bar;
    let last = window.scrollY;
    let frame = 0;
    const show = (): void => {
      delete nav.dataset["hidden"];
    };
    const onScroll = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const atEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 8;
        const focusInside = nav.contains(document.activeElement);
        if (y > last + 6 && y > 160 && !atEnd && !focusInside) nav.dataset["hidden"] = "";
        else if (y < last - 6 || atEnd || y <= 160) show();
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    nav.addEventListener("focusin", show);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      nav.removeEventListener("focusin", show);
    };
  });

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

<nav class="tabbar" aria-label="Primary" bind:this={bar}>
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
