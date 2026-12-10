<script lang="ts">
  import { untrack } from "svelte";

  /**
   * Every note, with the two things you do to one: open it, or delete it.
   *
   * Deleting asks first and says what it will do, because a note is the only
   * thing in this studio that cannot be recovered from git.
   */
  type Row = {
    id: string;
    slug: string;
    title: string;
    status: "draft" | "published";
    tags: string[];
    when: string;
  };

  type Props = { rows: Row[] };

  const { rows }: Props = $props();

  /* Seeded once and owned from then on: the list is edited in place, so a
     re-render of the prop must not undo a row that was just removed. */
  let items = $state<Row[]>(untrack(() => [...rows]));
  let pending = $state<string | null>(null);
  let error = $state("");

  async function remove(row: Row): Promise<void> {
    const sure = confirm(
      `Delete this note?\n\n“${row.title}”\n\nIt is not in git, so this cannot be undone.`,
    );
    if (!sure) return;

    pending = row.id;
    error = "";

    try {
      const response = await fetch("/api/admin/notes", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: row.id }),
      });
      if (!response.ok) {
        error = "That did not delete. Try again.";
        return;
      }
      items = items.filter((item) => item.id !== row.id);
    } catch {
      error = "That did not delete. You may be offline.";
    } finally {
      pending = null;
    }
  }
</script>

<p class="StudioError" role="alert">{error}</p>

<ul class="StudioList">
  {#each items as row (row.id)}
    <li class="StudioRow">
      <a class="StudioRow-title" href={`/studio/notes/${row.id}`}>{row.title}</a>

      <div class="StudioRow-actions">
        <a class="StudioButton" href={`/studio/notes/${row.id}`}>Edit</a>
        <button
          class="StudioButton"
          data-variant="danger"
          type="button"
          disabled={pending === row.id}
          onclick={() => remove(row)}
        >
          {pending === row.id ? "Deleting…" : "Delete"}
        </button>
      </div>

      <div class="StudioRow-meta">
        <span class="StudioTag" data-status={row.status}>{row.status}</span>
        <span>{row.when}</span>
        {#each row.tags as tag (tag)}
          <span>#{tag}</span>
        {/each}
        {#if row.status === "published"}
          <a href={`/notes/${row.slug}/`}>/notes/{row.slug}</a>
        {/if}
      </div>
    </li>
  {/each}
</ul>
