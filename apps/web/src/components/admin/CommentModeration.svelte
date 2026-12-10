<script lang="ts">
  import { untrack } from "svelte";

  /**
   * Comment moderation: hide one, or put it back.
   *
   * Nothing here deletes. A hidden comment keeps its place in the thread, so
   * a reply does not lose its parent, and a decision made in a hurry can be
   * undone. Deleting is the author's own right, on the article.
   */
  type Row = {
    id: string;
    articleSlug: string;
    bodyHtml: string;
    status: "visible" | "hidden";
    author: string;
    when: string;
  };

  type Props = { rows: Row[] };

  const { rows }: Props = $props();

  /* Seeded once and owned from then on: the list is edited in place, so a
     re-render of the prop must not undo a row that was just removed. */
  let items = $state<Row[]>(untrack(() => [...rows]));
  let pending = $state<string | null>(null);
  let error = $state("");

  async function toggle(row: Row): Promise<void> {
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

<p class="StudioError" role="alert">{error}</p>

<ul class="StudioList">
  {#each items as row (row.id)}
    <li class="StudioRow" class:is-hidden={row.status === "hidden"}>
      <div class="StudioRow-title ModeratedBody">
        <!-- Sanitized once when it was written; see lib/server/comments.ts. -->
        {@html row.bodyHtml}
      </div>

      <div class="StudioRow-actions">
        <button
          class="StudioButton"
          data-variant={row.status === "hidden" ? undefined : "danger"}
          type="button"
          disabled={pending === row.id}
          onclick={() => toggle(row)}
        >
          {#if pending === row.id}
            Saving…
          {:else if row.status === "hidden"}
            Restore
          {:else}
            Hide
          {/if}
        </button>
      </div>

      <div class="StudioRow-meta">
        <span class="StudioTag" data-status={row.status === "hidden" ? "draft" : "published"}>
          {row.status}
        </span>
        <span>{row.author}</span>
        <span>{row.when}</span>
        <a href={`/writing/${row.articleSlug}/#comments`}>{row.articleSlug}</a>
      </div>
    </li>
  {/each}
</ul>
