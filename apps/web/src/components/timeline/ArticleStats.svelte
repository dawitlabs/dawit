<script lang="ts">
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

  let likers = $state<Liker[]>([]);
  let likeTotal = $state(0);
  let views = $state(0);
  let loaded = $state(false);

  $effect(() => {
    const slug = articleSlug;
    void (async () => {
      try {
        const response = await fetch(`/api/reactions?article=${encodeURIComponent(slug)}`);
        if (!response.ok) return;
        const state = (await response.json()) as {
          likers?: Liker[];
          likeTotal?: number;
          views?: number;
        };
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

  const named = $derived(likers.slice(0, 3).map((liker) => liker.name));
  const rest = $derived(Math.max(0, likeTotal - named.length));
</script>

{#if loaded && (likeTotal > 0 || views > 0)}
  <div class="ArticleStats">
    {#if views > 0}
      <p class="page-views">
        <CountUp value={views} label={views === 1 ? "read" : "reads"} />
        {views === 1 ? "read" : "reads"}
      </p>
    {/if}

    {#if likeTotal > 0}
      <p class="stats-head"><CountUp value={likeTotal} label="likes" /> likes</p>

      <ul class="Likes">
        {#each likers as liker (liker.name)}
          <li>
            {#if liker.image}
              <img src={liker.image} alt="" width="24" height="24" loading="lazy" />
            {:else}
              <span class="Likes-initial" aria-hidden="true">{initial(liker.name)}</span>
            {/if}
          </li>
        {/each}
      </ul>

      <p class="stats-names">
        {named.join(", ")}{#if rest > 0}&nbsp;and {rest} more{/if}
      </p>
    {/if}
  </div>
{/if}
