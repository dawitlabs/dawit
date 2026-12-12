<script lang="ts">
  import { loadReactions } from "../../lib/reactions";
  import CountUp from "./CountUp.svelte";

  /**
   * The row of readers who liked an article, and how many have read it.
   *
   * Both come from `/api/reactions`, which returns the whole footer in one
   * round trip. They are fetched rather than rendered because the page is
   * prerendered: a figure baked in at build time would be the figure on the
   * day it was built.
   *
   * The names are public and the privacy notice says so. A reader who would
   * rather not appear is told, on that page, not to press the button.
   */
  type Liker = { name: string; image: string | null };

  type Props = {
    articleSlug: string;
  };

  const { articleSlug }: Props = $props();

  /** As many faces as read as a crowd without wrapping on a phone. */
  const FACES = 5;

  let likers = $state<Liker[]>([]);
  let likeTotal = $state(0);
  let views = $state(0);
  let loaded = $state(false);

  $effect(() => {
    const slug = articleSlug;
    void (async () => {
      try {
        const state = await loadReactions(slug);
        likers = state.likers ?? [];
        likeTotal = state.likeTotal ?? 0;
        views = state.views ?? 0;
        loaded = true;
      } catch {
        /* Offline or blocked: the row stays absent rather than showing a lie. */
      }
    })();
  });

  /** The first letter stands in where a reader has no picture. */
  const initial = (name: string): string => name.trim().charAt(0).toUpperCase() || "?";

  const others = $derived(likeTotal - 1);
</script>

<!-- Always there, so the line below it does not move when the figures arrive. -->
<div class="ArticleStats">
  {#if loaded}
    {#if likers[0]}
      <ul class="Likes" aria-hidden="true">
        {#each likers.slice(0, FACES) as liker}
          <li>
            {#if liker.image}
              <img src={liker.image} alt="" width="28" height="28" loading="lazy" />
            {:else}
              <span class="Likes-initial">{initial(liker.name)}</span>
            {/if}
          </li>
        {/each}
      </ul>

      <p>
        Liked by <strong>{likers[0].name}</strong>
        {#if others > 0}and {others} {others === 1 ? "other" : "others"}{/if}
      </p>
    {/if}

    {#if views > 0}
      <p class="page-views">
        <CountUp value={views} label={views === 1 ? "read" : "reads"} />
        <span aria-hidden="true">{views === 1 ? "read" : "reads"}</span>
      </p>
    {/if}
  {/if}
</div>
