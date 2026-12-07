<script lang="ts">
  /**
   * Lucide marks for `.astro` templates. Astro type-checks imports of `.svelte`
   * files but not the `~icons/*` virtual modules, which this project types for
   * Svelte; routing the few marks Astro needs through one component keeps them
   * on the icon library without a type suppression. Server-rendered, so it
   * ships no JavaScript.
   */
  import ArrowRight from "~icons/lucide/arrow-right";
  import Search from "~icons/lucide/search";

  const ICONS = { "arrow-right": ArrowRight, search: Search } as const;

  type Props = { name: keyof typeof ICONS };
  const { name }: Props = $props();
  const Glyph = $derived(ICONS[name]);
</script>

<Glyph />
