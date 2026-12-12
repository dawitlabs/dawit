<script lang="ts" module>
  export type PostRow = {
    key: string;
    kind: "article" | "note";
    noteId: string | null;
    title: string;
    excerpt: string;
    status: "published" | "draft" | "scheduled";
    when: string;
    tags: string[];
    views: number | null;
    finishRate: number | null;
    likes: number;
    comments: number | null;
    viewHref: string | null;
    editHref: string;
    /** Where this post can be emailed to subscribers from. Published articles only. */
    mailHref: string | null;
  };
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import IconEye from "~icons/lucide/eye";
  import IconHeart from "~icons/lucide/heart";
  import IconMessage from "~icons/lucide/message-circle";
  import IconCheck from "~icons/lucide/circle-check";
  import IconSearch from "~icons/lucide/search";

  /**
   * Articles and notes as one list of cards, after beehiiv's posts page: a
   * status pill and a chain of lifetime numbers under each title.
   *
   * Articles live in git, so their edit button opens the file on GitHub. Notes
   * live in the database, so only a note can be deleted from here.
   */

  type Tab = "all" | "article" | "note" | "draft";

  type Props = { rows: PostRow[] };

  const { rows }: Props = $props();

  /* Seeded once and owned from then on: a deleted row must stay deleted. */
  let items = $state<PostRow[]>(untrack(() => [...rows]));
  let tab = $state<Tab>("all");
  let query = $state("");
  let pending = $state<string | null>(null);
  let error = $state("");

  const matchesTab = (row: PostRow, which: Tab): boolean =>
    which === "all" ? true : which === "draft" ? row.status !== "published" : row.kind === which;

  const tabs = $derived(
    (
      [
        ["all", "All"],
        ["article", "Articles"],
        ["note", "Notes"],
        ["draft", "Drafts"],
      ] as const
    ).map(([id, label]) => ({ id, label, count: items.filter((row) => matchesTab(row, id)).length })),
  );

  const visible = $derived(
    items.filter(
      (row) =>
        matchesTab(row, tab) && row.title.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );

  async function remove(row: PostRow): Promise<void> {
    if (row.noteId === null) return;
    const sure = confirm(
      `Delete this note?\n\n“${row.title}”\n\nIt is not in git, so this cannot be undone.`,
    );
    if (!sure) return;

    pending = row.key;
    error = "";
    try {
      const response = await fetch("/api/admin/notes", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: row.noteId }),
      });
      if (!response.ok) {
        error = "That did not delete. Try again.";
        return;
      }
      items = items.filter((item) => item.key !== row.key);
    } catch {
      error = "That did not delete. You may be offline.";
    } finally {
      pending = null;
    }
  }
</script>

<div class="StudioPosts-bar">
  <div class="StudioTabs" role="group" aria-label="Show">
    {#each tabs as option (option.id)}
      <button
        type="button"
        aria-pressed={tab === option.id}
        onclick={() => (tab = option.id)}
      >
        {option.label} <span>{option.count}</span>
      </button>
    {/each}
  </div>

  <label class="StudioSearch">
    <IconSearch aria-hidden="true" />
    <span class="sr-only">Search posts</span>
    <input type="search" placeholder="Search posts" bind:value={query} />
  </label>
</div>

<p class="StudioError" role="alert">{error}</p>

{#if visible.length === 0}
  <p class="StudioEmpty">
    {#if query.trim() !== ""}
      Nothing matches “{query.trim()}”.
    {:else}
      Nothing here yet. <a href="/studio/compose">Write a note.</a>
    {/if}
  </p>
{:else}
  <ul class="StudioList">
    {#each visible as row (row.key)}
      <li class="StudioPost">
        <div class="StudioPost-body">
          <a class="StudioPost-title" href={row.kind === "note" ? row.editHref : (row.viewHref ?? row.editHref)}>
            {row.title}
          </a>
          {#if row.excerpt}
            <p class="StudioPost-excerpt">{row.excerpt}</p>
          {/if}

          <div class="StudioPost-meta">
            <span class="StudioTag" data-status={row.status === "published" ? "published" : "draft"}>
              {row.status}
            </span>
            <span>{row.kind === "article" ? "Article" : "Note"} · {row.when}</span>
            {#each row.tags as tag (tag)}
              <span>#{tag}</span>
            {/each}
          </div>

          <ul class="StudioStats" aria-label="Lifetime numbers">
            {#if row.views !== null}
              <li><IconEye aria-hidden="true" />{row.views} <span>views</span></li>
            {/if}
            {#if row.finishRate !== null}
              <li><IconCheck aria-hidden="true" />{row.finishRate}% <span>finished</span></li>
            {/if}
            <li><IconHeart aria-hidden="true" />{row.likes} <span>{row.likes === 1 ? "like" : "likes"}</span></li>
            {#if row.comments !== null}
              <li>
                <IconMessage aria-hidden="true" />{row.comments}
                <span>{row.comments === 1 ? "comment" : "comments"}</span>
              </li>
            {/if}
          </ul>
        </div>

        <div class="StudioPost-actions">
          <a
            class="StudioButton"
            href={row.editHref}
            rel={row.kind === "article" ? "noopener" : undefined}
          >
            {row.kind === "article" ? "Edit on GitHub" : "Edit"}
          </a>
          {#if row.viewHref}
            <a class="StudioButton" href={row.viewHref}>View</a>
          {/if}
          {#if row.mailHref}
            <a class="StudioButton" href={row.mailHref}>Email</a>
          {/if}
          {#if row.noteId !== null}
            <button
              class="StudioButton"
              data-variant="danger"
              type="button"
              disabled={pending === row.key}
              onclick={() => remove(row)}
            >
              {pending === row.key ? "Deleting…" : "Delete"}
            </button>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
{/if}
