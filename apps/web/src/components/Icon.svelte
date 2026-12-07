<script lang="ts">
  /**
   * Lucide marks for `.astro` templates. Astro type-checks imports of `.svelte`
   * files but not the `~icons/*` virtual modules, which this project types for
   * Svelte, so the few marks Astro needs go through this one component.
   * Server-rendered, so it ships no JavaScript.
   *
   * A static branch, not a lookup table: a component chosen through `$derived`
   * rendered its hydration markers and no SVG on the server.
   */
  import ArrowRight from "~icons/lucide/arrow-right";
  import Search from "~icons/lucide/search";

  type Props = { name: "arrow-right" | "search" };
  const { name }: Props = $props();
</script>

{#if name === "search"}
  <Search />
{:else}
  <ArrowRight />
{/if}
