<script lang="ts">
  /**
   * Primary navigation for a phone, in the half of the screen a thumb reaches.
   *
   * Rendered without a client directive: it is three links and a button, so it
   * ships as HTML and costs no JavaScript. The search entry is a real button
   * because the dialog it opens is already wired to `data-search-trigger`.
   */
  import HomeIcon from "~icons/lucide/house";
  import WritingIcon from "~icons/lucide/book-open";
  import AboutIcon from "~icons/lucide/circle-user";
  import SearchIcon from "~icons/lucide/search";

  type Props = { currentPath: string };
  const { currentPath }: Props = $props();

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
  <a class="tabbar__tab" href="/about" aria-current={isCurrent("/about") ? "page" : undefined}>
    <span class="tabbar__icon" aria-hidden="true"><AboutIcon /></span>
    <span class="tabbar__label">About</span>
  </a>
  <button type="button" class="tabbar__tab" data-search-trigger aria-label="Search writing">
    <span class="tabbar__icon" aria-hidden="true"><SearchIcon /></span>
    <span class="tabbar__label">Search</span>
  </button>
</nav>
