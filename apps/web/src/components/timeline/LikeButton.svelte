<script lang="ts">
  /**
   * The feed's like button.
   *
   * It writes a real `like` reaction through `/api/reactions`, the same
   * endpoint the article page's reaction row uses, so a like given in the
   * feed is the same like the article shows.
   *
   * Optimistic, which is safe because a reaction's uniqueness is a database
   * constraint rather than a property of this component's state: the worst a
   * double tap can do is send a second request that inserts nothing. The
   * server's reply replaces the prediction rather than merging into it.
   */
  type Props = {
    articleSlug: string;
    canParticipate: boolean;
    onDenied?: (() => void) | undefined;
  };

  const { articleSlug, canParticipate, onDenied }: Props = $props();

  /** How far down the heart the liquid sits. 24 is empty, 2 is brimming. */
  const EMPTY_Y = 24;
  const FULL_Y = 2;
  const PREVIEW_Y = 16.6;

  let count = $state<number | null>(null);
  let liked = $state(false);
  let busy = $state(false);
  let shaking = $state(false);
  let burst = $state<{ id: number; dx: string; dy: string; size: string; tone: number }[]>([]);
  let announcement = $state("");

  const surfaceY = $derived(liked ? FULL_Y : EMPTY_Y);

  /** A unique id per instance, because a clipPath is referenced by id. */
  const clipId = $derived(`like-fill-${articleSlug}`);

  async function loadState(): Promise<void> {
    try {
      const response = await fetch(
        `/api/reactions?article=${encodeURIComponent(articleSlug)}`,
      );
      if (!response.ok) return;
      const state = (await response.json()) as {
        counts: Record<string, number>;
        mine: string[];
      };
      count = state.counts["like"] ?? 0;
      liked = state.mine.includes("like");
    } catch {
      /* Offline or blocked: the button stays inert rather than showing a lie. */
    }
  }

  $effect(() => {
    void loadState();
  });

  function spark(): void {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const now = Date.now();
    burst = Array.from({ length: 10 }, (_, index) => {
      const angle = (index / 10) * Math.PI * 2 + Math.random() * 0.4;
      const distance = 14 + Math.random() * 10;
      return {
        id: now + index,
        dx: `${Math.cos(angle) * distance}px`,
        dy: `${Math.sin(angle) * distance}px`,
        size: `${2 + Math.random() * 2.5}px`,
        tone: index % 3,
      };
    });
    shaking = true;
    setTimeout(() => {
      burst = [];
      shaking = false;
    }, 650);
  }

  async function toggle(): Promise<void> {
    if (busy) return;
    if (!canParticipate) {
      onDenied?.();
      return;
    }

    const next = !liked;
    const previousCount = count;
    busy = true;

    liked = next;
    count = (count ?? 0) + (next ? 1 : -1);
    if (next) spark();
    announcement = next ? "Liked" : "Like removed";

    try {
      const response = await fetch("/api/reactions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ articleSlug, kind: "like", active: next }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const state = (await response.json()) as {
        counts: Record<string, number>;
        mine: string[];
      };
      count = state.counts["like"] ?? 0;
      liked = state.mine.includes("like");
    } catch {
      liked = !next;
      count = previousCount;
      announcement = "That did not save. Try again.";
    } finally {
      busy = false;
    }
  }

  const WAVE_BACK =
    "M-24 0q3.5 2.2 7 0q3.5 -2.2 7 0q3.5 2.2 7 0q3.5 -2.2 7 0q3.5 2.2 7 0q3.5 -2.2 7 0q3.5 2.2 7 0q3.5 -2.2 7 0q3.5 2.2 7 0q3.5 -2.2 7 0q3.5 2.2 7 0q3.5 -2.2 7 0L60 26L-24 26Z";
  const WAVE_FRONT =
    "M-24 0q3.5 -3.2 7 0q3.5 3.2 7 0q3.5 -3.2 7 0q3.5 3.2 7 0q3.5 -3.2 7 0q3.5 3.2 7 0q3.5 -3.2 7 0q3.5 3.2 7 0q3.5 -3.2 7 0q3.5 3.2 7 0q3.5 -3.2 7 0q3.5 3.2 7 0L60 26L-24 26Z";
  const HEART_SOLID =
    "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";
  const HEART_OUTLINE =
    "m12.1 18.55l-.1.1l-.11-.1C7.14 14.24 4 11.39 4 8.5C4 6.5 5.5 5 7.5 5c1.54 0 3.04 1 3.57 2.36h1.86C13.46 6 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5c0 2.89-3.14 5.74-7.9 10.05M16.5 3c-1.74 0-3.41.81-4.5 2.08C10.91 3.81 9.24 3 7.5 3C4.42 3 2 5.41 2 8.5c0 3.77 3.4 6.86 8.55 11.53L12 21.35l1.45-1.32C18.6 15.36 22 12.27 22 8.5C22 5.41 19.58 3 16.5 3Z";
</script>

<div class="LikeButton">
  <button
    type="button"
    class="like-button"
    class:is-shaking={shaking}
    aria-pressed={liked}
    aria-label={count === null
      ? "Like this post"
      : `Like this post. ${count} ${count === 1 ? "like" : "likes"}.`}
    disabled={busy}
    onclick={toggle}
  >
    <span class="like-shake">
      <span class="like-count" aria-hidden="true">{count ?? ""}</span>

      <span class="like-heart-wrap">
        <svg
          class="like-heart"
          viewBox="0 0 24 24"
          width="24"
          height="24"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <clipPath id={clipId}>
              <path d={HEART_SOLID} />
            </clipPath>
          </defs>

          <g clip-path="url(#{clipId})">
            <g class="like-liquid like-liquid-preview" style="--surface-y: {PREVIEW_Y}">
              <path class="like-wave like-wave-back" d={WAVE_BACK} />
              <path class="like-wave like-wave-front" d={WAVE_FRONT} />
            </g>
            <g class="like-liquid" style="--surface-y: {surfaceY}">
              <path class="like-wave like-wave-back" d={WAVE_BACK} />
              <path class="like-wave like-wave-front" d={WAVE_FRONT} />
            </g>
          </g>

          <path class="like-heart-outline" d={HEART_OUTLINE} />
        </svg>

        <span class="like-fx" aria-hidden="true">
          {#each burst as particle (particle.id)}
            <i
              class="like-particle like-tone-{particle.tone}"
              style="--dx: {particle.dx}; --dy: {particle.dy}; --particle-size: {particle.size}; animation: like-particle-fly 0.6s var(--ease-out-4) forwards"
            ></i>
          {/each}
          {#if shaking}
            <i class="like-ring" style="animation: like-ring-pop 0.55s var(--ease-out-4) forwards"
            ></i>
          {/if}
        </span>
      </span>
    </span>
  </button>

  <span class="sr-only" aria-live="polite">{announcement}</span>
</div>
