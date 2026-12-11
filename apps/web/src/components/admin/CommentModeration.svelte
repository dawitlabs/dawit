<script lang="ts" module>
  export type ModerationItem = {
    id: string;
    articleSlug: string;
    articleTitle: string;
    bodyHtml: string;
    status: "visible" | "hidden";
    author: string;
    when: string;
  };
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import IconEyeOff from "~icons/lucide/eye-off";
  import IconRotate from "~icons/lucide/rotate-ccw";
  import IconExternal from "~icons/lucide/external-link";

  /**
   * Comment moderation as a queue, after Reddit's mod queue: one filter for
   * what readers can see and one for what has been hidden, and the action
   * under each comment rather than at the end of a row.
   *
   * Nothing here deletes. A hidden comment keeps its place in the thread, so
   * a reply does not lose its parent, and a decision made in a hurry can be
   * undone. Deleting is the author's own right, on the article.
   */
  type Props = { rows: ModerationItem[] };
  type Filter = "visible" | "hidden";

  const { rows }: Props = $props();

  /* Seeded once and owned from then on, so a moderated row moves between filters. */
  let items = $state<ModerationItem[]>(untrack(() => [...rows]));
  let filter = $state<Filter>("visible");
  let pending = $state<string | null>(null);
  let error = $state("");

  const counts = $derived({
    visible: items.filter((row) => row.status === "visible").length,
    hidden: items.filter((row) => row.status === "hidden").length,
  });
  const shown = $derived(items.filter((row) => row.status === filter));

  async function toggle(row: ModerationItem): Promise<void> {
    const next = row.status === "hidden" ? "visible" : "hidden";
    pending = row.id;
    error = "";

    try {
      const response = await fetch("/api/admin/comments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: row.id, status: next }),
      });
      if (!response.ok) {
        error = "That did not change. Try again.";
        return;
      }
      items = items.map((item) =>
        item.id === row.id ? Object.assign({}, item, { status: next }) : item,
      );
    } catch {
      error = "That did not change. You may be offline.";
    } finally {
      pending = null;
    }
  }
</script>

<div class="StudioTabs" role="group" aria-label="Show">
  <button type="button" aria-pressed={filter === "visible"} onclick={() => (filter = "visible")}>
    Live <span>{counts.visible}</span>
  </button>
  <button type="button" aria-pressed={filter === "hidden"} onclick={() => (filter = "hidden")}>
    Hidden <span>{counts.hidden}</span>
  </button>
</div>

<p class="StudioError" role="alert">{error}</p>

{#if shown.length === 0}
  <p class="StudioEmpty">
    {filter === "hidden" ? "Nothing has been hidden." : "No live comments. The queue is clear."}
  </p>
{:else}
  <ul class="StudioList">
    {#each shown as row (row.id)}
      <li class="StudioQueue">
        <p class="StudioQueue-head">
          <span class="StudioQueue-avatar" aria-hidden="true">{row.author.slice(0, 1).toUpperCase()}</span>
          <strong>{row.author}</strong>
          <span>on</span>
          <a href={`/writing/${row.articleSlug}/#comments`}>{row.articleTitle}</a>
          <span>· {row.when}</span>
        </p>

        <div class="StudioQueue-body ModeratedBody">
          <!-- Sanitized once when it was written; see lib/server/comments.ts. -->
          {@html row.bodyHtml}
        </div>

        <div class="StudioQueue-actions">
          <button
            class="StudioButton"
            data-variant={row.status === "hidden" ? "primary" : "danger"}
            type="button"
            disabled={pending === row.id}
            onclick={() => toggle(row)}
          >
            {#if row.status === "hidden"}
              <IconRotate aria-hidden="true" />{pending === row.id ? "Restoring…" : "Restore"}
            {:else}
              <IconEyeOff aria-hidden="true" />{pending === row.id ? "Hiding…" : "Hide"}
            {/if}
          </button>
          <a class="StudioButton" href={`/writing/${row.articleSlug}/#comments`}>
            <IconExternal aria-hidden="true" />Open thread
          </a>
        </div>
      </li>
    {/each}
  </ul>
{/if}
