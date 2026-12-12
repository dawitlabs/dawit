<script lang="ts">
  import { untrack } from "svelte";

  import { ARTICLE_SLUG, articleSlug } from "../../lib/article-schema";
  import type { DraftContent } from "../../lib/server/db/schema";
  import { findChatTraces } from "../../lib/chat-traces";
  import { drawShareCard } from "../../lib/share-card";
  import MarkdownField from "./MarkdownField.svelte";
  import TopicsField from "./TopicsField.svelte";

  /**
   * Writes an article, or a new version of a published one.
   *
   * What is typed is saved as a private draft as it goes. Publishing commits
   * the article and its share image to the repository, and the site rebuilds
   * itself from there, which is why it is a minute or two behind the button.
   */
  type Props = {
    id: string;
    /** The published article this revises, or null for a new one. */
    article: string | null;
    initial: DraftContent;
    /** Whether `initial` is a saved draft rather than a blank page or the published text. */
    isDraft: boolean;
    categories: string[];
    knownTags: string[];
    canPublish: boolean;
  };

  const { id, article, initial, isDraft, categories, knownTags, canPublish }: Props = $props();

  let content = $state<DraftContent>(untrack(() => $state.snapshot(initial)));
  let hasOwnSlug = $state(untrack(() => article !== null || initial.slug !== articleSlug(initial.title)));
  let markUpdated = $state(false);
  let card = $state("");
  let previewHtml = $state("");

  type Saving = "idle" | "waiting" | "saving" | "saved" | "failed";
  let saving = $state<Saving>(untrack(() => (isDraft ? "saved" : "idle")));
  const SAVING: Record<Saving, string> = {
    idle: "",
    waiting: "Unsaved changes",
    saving: "Saving…",
    saved: "Draft saved. Only you can see it.",
    failed: "The draft did not save. Keep this page open and try again.",
  };

  type Publishing = "idle" | "sending" | "building" | "live";
  let publishing = $state<Publishing>("idle");
  let error = $state("");

  /* Longer than a category may be, so no real one can be mistaken for it. */
  const NEW_CATEGORY = "new-category".padEnd(61, "-");
  let isNewCategory = $state(untrack(() => categories.length === 0));
  /* One made here is in no article yet, so it is listed beside those that are. */
  const options = $derived(
    [...new Set([...categories, content.category])].filter((name) => name !== ""),
  );

  function pickCategory(event: Event & { currentTarget: HTMLSelectElement }): void {
    isNewCategory = event.currentTarget.value === NEW_CATEGORY;
    content.category = isNewCategory ? "" : event.currentTarget.value;
  }

  function chooseExisting(): void {
    isNewCategory = false;
    content.category = "";
  }

  /** "systems" is the "Systems" there already is, not a second one beside it. */
  function settleCategory(): void {
    const name = content.category.trim().replace(/\s+/g, " ");
    content.category =
      categories.find((existing) => existing.toLowerCase() === name.toLowerCase()) ?? name;
  }

  function focusNow(field: HTMLInputElement): void {
    field.focus();
  }

  const slug = $derived(hasOwnSlug ? content.slug : articleSlug(content.title));
  const missing = $derived(
    [
      content.title.trim() === "" && "a title",
      content.description.trim() === "" && "a description",
      content.category.trim() === "" && "a category",
      content.body.trim() === "" && "some text",
      !ARTICLE_SLUG.test(slug) && "an address made of a-z, 0-9 and -",
    ].filter((item) => item !== false),
  );

  const payload = (): { id: string; article: string | null; content: DraftContent } => ({
    id,
    article,
    content: { ...$state.snapshot(content), slug },
  });

  /* Saves follow one another: an older one that arrived last would undo a newer one. */
  let queue: Promise<unknown> = Promise.resolve();

  function save(): Promise<unknown> {
    clearTimeout(saveTimer);
    const body = JSON.stringify(payload());
    saving = "saving";
    queue = queue.then(async () => {
      const response = await fetch("/api/admin/articles", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body,
      }).catch(() => null);
      if (saving === "saving") saving = response?.ok ? "saved" : "failed";
    });
    return queue;
  }

  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let lastSeen = untrack(() => JSON.stringify(payload().content));

  $effect(() => {
    const now = JSON.stringify(payload().content);
    if (now === lastSeen || publishing !== "idle") return;
    lastSeen = now;
    saving = "waiting";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void save(), 1500);
  });

  let previewTimer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    const body = content.body;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      void (async () => {
        const response = await fetch("/api/admin/preview", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ body, kind: "article" }),
        }).catch(() => null);
        /* A failed preview leaves the last good one rather than blanking. */
        if (!response?.ok) return;
        previewHtml = ((await response.json()) as { html: string }).html;
      })();
    }, 300);
    return () => clearTimeout(previewTimer);
  });

  $effect(() => {
    const words = { title: content.title.trim() || "Untitled", category: content.category.trim() };
    const timer = setTimeout(() => {
      drawShareCard(words).then(
        (drawn) => (card = drawn),
        () => (error = "The share image could not be drawn. Reload the page to try again."),
      );
    }, 300);
    return () => clearTimeout(timer);
  });

  const REFUSED: Record<string, string> = {
    taken: "There is already an article at that address. Change the address and publish again.",
    changed:
      "This article was changed on GitHub since you opened it, so nothing was published. Copy your text, discard these changes, and start from the newer version.",
    busy: "GitHub was busy with another change. Nothing was published. Try again in a moment.",
    closed: "Publishing is not set up yet. Your draft is safe.",
    key: "GitHub did not accept the access key. It may have expired. Your draft is safe.",
    invalid: "Something in the article was not accepted. Check the fields and try again.",
  };

  async function publish(): Promise<void> {
    if (missing.length > 0 || publishing !== "idle" || !canPublish) return;
    const question = article
      ? "Publish these changes to the live article?"
      : `Publish “${content.title.trim()}”?\n\nIt will be at /writing/${slug}/, and the address cannot be changed here afterwards.`;
    const left = findChatTraces(
      [content.title, content.description, content.body].join("\n\n"),
    ).filter(({ kind }) => kind === "leftover");
    const warning =
      left.length === 0
        ? ""
        : `Wait: this still has text left over from a chat.\n\n${left
            .slice(0, 5)
            .map(({ text }) => `• ${text}`)
            .join("\n")}\n\nCancel to fix it, or OK to publish it as it is.\n\n`;
    if (!confirm(warning + question)) return;

    publishing = "sending";
    error = "";
    clearTimeout(saveTimer);
    await queue;
    try {
      const drawn = await drawShareCard({
        title: content.title.trim(),
        category: content.category.trim(),
      });
      const response = await fetch("/api/admin/articles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...payload(),
          markUpdated: article !== null && markUpdated,
          card: drawn.slice(drawn.indexOf(",") + 1),
        }),
      });
      const { status } = (await response.json()) as { status: string };
      if (status !== "published") {
        error = REFUSED[status] ?? "That did not publish. Your draft is safe. Try again.";
        publishing = "idle";
        return;
      }
      publishing = "building";
      saving = "idle";
      if (!article) void waitUntilLive();
    } catch {
      error = "No answer came back. Check the article on the site before you try again.";
      publishing = "idle";
    }
  }

  /** A new address answers once the rebuilt site is live. */
  async function waitUntilLive(): Promise<void> {
    const deadline = Date.now() + 8 * 60_000;
    const check = async (): Promise<void> => {
      const page = await fetch(`/writing/${slug}/`, { method: "HEAD", cache: "no-store" }).catch(
        () => null,
      );
      if (page?.ok) publishing = "live";
      else if (Date.now() < deadline) setTimeout(() => void check(), 10_000);
    };
    await check();
  }

  async function discard(): Promise<void> {
    const question = article
      ? "Discard your changes? The published article stays as it is."
      : "Delete this draft? This cannot be undone.";
    if (!confirm(question)) return;
    clearTimeout(saveTimer);
    publishing = "sending";
    await queue;
    await fetch("/api/admin/articles", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => null);
    location.assign("/studio/posts");
  }
</script>

<svelte:window
  onbeforeunload={(event) => {
    if (saving === "waiting" || saving === "failed") event.preventDefault();
  }}
/>

{#if publishing === "building" || publishing === "live"}
  <section class="StudioEmpty ArticleDone" role="status">
    <h2>{publishing === "live" ? "It is live" : "Published"}</h2>
    <p>
      {#if publishing === "live"}
        <a href={`/writing/${slug}/`}>Read it on the site</a>
      {:else if article}
        The site is rebuilding. Your changes show in about two minutes.
      {:else}
        The site is rebuilding. This page will say when the article is up, in about two minutes.
      {/if}
    </p>
    <a class="StudioButton" href="/studio/posts">Back to posts</a>
  </section>
{:else}
  <div class="Composer ArticleEditor">
    <div class="Composer-form">
      <label class="Composer-field">
        <span>Title</span>
        <input type="text" bind:value={content.title} maxlength="120" />
      </label>

      <label class="Composer-field">
        <span>Description</span>
        <textarea
          class="ArticleEditor-short"
          bind:value={content.description}
          rows="3"
          maxlength="300"
          aria-describedby="description-hint"
        ></textarea>
      </label>
      <p class="Composer-hint" id="description-hint">
        {content.description.length} characters. Google shows about the first 155. It is also the opening
        line of the article and the newsletter.
      </p>

      <MarkdownField
        bind:value={content.body}
        label="Article"
        placeholder="Write in Markdown. Press / to insert"
        rows={22}
        onpublish={() => void publish()}
      />

      <div class="DiagramForm-pair">
        {#if isNewCategory}
          <div class="Composer-field">
            <label for="new-category">New category</label>
            <input
              id="new-category"
              type="text"
              bind:value={content.category}
              maxlength="60"
              placeholder="Name it"
              onblur={settleCategory}
              use:focusNow
            />
            {#if categories.length > 0}
              <button type="button" class="ArticleEditor-back" onclick={chooseExisting}>
                Choose an existing one
              </button>
            {/if}
          </div>
        {:else}
          <label class="Composer-field">
            <span>Category</span>
            <select value={content.category} onchange={pickCategory}>
              <option value="" disabled>Choose one</option>
              {#each options as category (category)}
                <option value={category}>{category}</option>
              {/each}
              <option value={NEW_CATEGORY}>+ New category</option>
            </select>
          </label>
        {/if}
        <label class="Composer-field">
          <span>Address</span>
          <input
            type="text"
            value={slug}
            maxlength="80"
            disabled={article !== null}
            oninput={(event) => {
              hasOwnSlug = event.currentTarget.value !== "";
              content.slug = event.currentTarget.value;
            }}
          />
        </label>
      </div>

      <TopicsField bind:tags={content.tags} {knownTags} />

      <label class="ArticleEditor-check">
        <input type="checkbox" bind:checked={content.featured} />
        Feature this article
      </label>
      {#if article}
        <label class="ArticleEditor-check">
          <input type="checkbox" bind:checked={markUpdated} />
          Tell readers it was updated today
        </label>
      {/if}

      <p class="StudioError" role="alert">{error}</p>
      <p class="Composer-saved" role="status">{SAVING[saving]}</p>

      <div class="Composer-actions">
        <button
          class="StudioButton"
          data-variant="primary"
          type="button"
          disabled={missing.length > 0 || publishing !== "idle" || !canPublish}
          onclick={() => void publish()}
        >
          {publishing === "sending" ? "Publishing…" : article ? "Publish changes" : "Publish"}
        </button>
        <button
          class="StudioButton"
          type="button"
          disabled={saving === "saving" || publishing !== "idle"}
          onclick={() => void save()}
        >
          Save draft
        </button>
        {#if saving !== "idle"}
          <button
            class="StudioButton"
            data-variant="danger"
            type="button"
            disabled={publishing !== "idle"}
            onclick={() => void discard()}
          >
            {article ? "Discard changes" : "Delete draft"}
          </button>
        {/if}
      </div>
      {#if !canPublish}
        <p class="Composer-saved">
          Publishing is off: this site has no GitHub access key yet. Drafts still save.
        </p>
      {:else if missing.length > 0}
        <p class="Composer-saved">To publish it needs {missing.join(", ")}.</p>
      {/if}
    </div>

    <div class="Composer-preview ArticleEditor-preview">
      <p class="Composer-previewLabel">Share image</p>
      {#if card}
        <img class="ArticleEditor-card" src={card} alt="" width="1200" height="630" />
      {:else}
        <div class="ArticleEditor-card" aria-hidden="true"></div>
      {/if}

      <p class="Composer-previewLabel">As it will appear</p>
      <div class="ArticleEditor-page BlogDetail">
        <article>
          <h1>{content.title || "Untitled"}</h1>
          {#if previewHtml}
            {@html previewHtml}
          {:else}
            <p class="Composer-placeholder">Nothing yet.</p>
          {/if}
        </article>
      </div>
    </div>
  </div>
{/if}
