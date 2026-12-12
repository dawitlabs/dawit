<script lang="ts">
  import GlassMount from "./comments/GlassMount.svelte";
  import { forgetReactions, loadReactions, type ReactionKind as Kind } from "../lib/reactions";
  import { ReactionBar } from "./comments/glass";

  /**
   * One row of reactions for an article.
   *
   * Optimistic, which is safe because the uniqueness of a reaction is a
   * database constraint rather than a property of this component's own state: the
   * worst a double tap can do is send a second request that inserts nothing.
   * The server's reply replaces the prediction rather than being merged into
   * it, so a divergence resolves in the server's favour on the next tick.
   */
  type Tally = { counts: Record<Kind, number>; mine: Kind[] };

  type Props = {
    articleSlug: string;
    canParticipate: boolean;
    onDenied: () => void;
  };

  const { articleSlug, canParticipate, onDenied }: Props = $props();

  let tally = $state<Tally | null>(null);
  let failed = $state(false);
  let pending = $state<Set<Kind>>(new Set());

  $effect(() => {
    loadReactions(articleSlug).then(
      (state) => (tally = state),
      () => (failed = true),
    );
  });

  async function toggle(kind: Kind): Promise<void> {
    if (!canParticipate) {
      onDenied();
      return;
    }
    if (!tally || pending.has(kind)) return;

    const active = !tally.mine.includes(kind);

    // The prediction. Replaced wholesale by the server's own tally below.
    tally = {
      counts: { ...tally.counts, [kind]: tally.counts[kind] + (active ? 1 : -1) },
      mine: active ? [...tally.mine, kind] : tally.mine.filter((other: Kind) => other !== kind),
    };
    pending = new Set([...pending, kind]);

    try {
      const response = await fetch("/api/reactions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ articleSlug, kind, active }),
      });
      if (!response.ok) throw new Error(String(response.status));
      tally = (await response.json()) as Tally;
      forgetReactions();
    } catch {
      /*
       * Rolled back by asking the server what is true rather than by undoing
       * the prediction locally: the request may well have been applied before
       * the connection dropped, and inverting the guess would then be wrong
       * in the other direction.
       */
      try {
        forgetReactions();
        tally = await loadReactions(articleSlug);
      } catch {
        failed = true;
      }
    } finally {
      const next = new Set(pending);
      next.delete(kind);
      pending = next;
    }
  }
</script>

{#if failed}
  <p class="participation__note">Reactions could not be loaded.</p>
{:else if tally === null}
  <div class="reactions Skeleton Skeleton--bar" aria-busy="true">
    <span class="visually-hidden">Loading reactions</span>
  </div>
{:else}
  <GlassMount
    class="reactions"
    component={ReactionBar}
    props={{
      counts: tally.counts,
      mine: tally.mine,
      onToggle: (kind: Kind) => void toggle(kind),
    }}
  />
{/if}
