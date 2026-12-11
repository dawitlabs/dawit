<script lang="ts">
  import { untrack } from "svelte";

  /**
   * The note composer.
   *
   * It is the studio's landing page because it is the thing used most: a site
   * with four hundred notes and ninety articles is a site where posting has
   * to take seconds, not a form submission and a build.
   *
   * The preview is rendered by the server through the same sanitizer that
   * will store the note, so what is shown is what will be published. A
   * preview assembled separately in the browser would diverge the first time
   * the sanitizer dropped something it had happily displayed.
   */
  type Persona = { id: string; name: string; handle: string; avatar: string };

  type ExistingNote = {
    id: string;
    body: string;
    persona: string;
    tags: string[];
    link: string | null;
    status: "draft" | "published";
  } | null;

  type Props = {
    personas: Persona[];
    /** Topics already in use, offered as suggestions rather than a fixed list. */
    knownTags: string[];
    note?: ExistingNote;
  };

  const { personas, knownTags, note = null }: Props = $props();

  /*
   * Seeded from the props once and owned from then on: this is an editor, so
   * a change the author types must not be overwritten by the value the page
   * was rendered with. `untrack` is how that is said deliberately rather than
   * by accident.
   */
  let body = $state(untrack(() => note?.body ?? ""));
  let persona = $state(untrack(() => note?.persona ?? personas[0]?.id ?? ""));
  let tags = $state<string[]>(untrack(() => (note?.tags ? [...note.tags] : [])));
  let link = $state(untrack(() => note?.link ?? ""));
  let tagDraft = $state("");

  let previewHtml = $state("");
  let saving = $state(false);
  let error = $state("");
  let saved = $state("");

  const chosenPersona = $derived(personas.find((p) => p.id === persona) ?? personas[0]);
  const canSave = $derived(body.trim().length > 0 && !saving);

  /** Tags not yet on this note, so the suggestion row shrinks as you use it. */
  const suggestions = $derived(knownTags.filter((tag) => !tags.includes(tag)).slice(0, 12));

  /*
   * The preview is debounced rather than fired per keystroke: it is a server
   * round trip, and a request per character would queue behind itself and
   * show an older body than the one on screen.
   */
  let previewTimer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    const source = body;
    clearTimeout(previewTimer);
    if (source.trim() === "") {
      previewHtml = "";
      return;
    }
    previewTimer = setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch("/api/admin/preview", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ body: source }),
          });
          if (!response.ok) return;
          const data = (await response.json()) as { html?: string };
          previewHtml = data.html ?? "";
        } catch {
          /* A failed preview leaves the last good one rather than blanking. */
        }
      })();
    }, 250);

    return () => clearTimeout(previewTimer);
  });

  function addTag(value: string): void {
    const clean = value.trim().toLowerCase().replace(/^#/, "");
    if (clean === "" || tags.includes(clean)) return;
    tags = [...tags, clean];
    tagDraft = "";
  }

  function removeTag(value: string): void {
    tags = tags.filter((tag) => tag !== value);
  }

  function onTagKey(event: KeyboardEvent): void {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(tagDraft);
      return;
    }
    /* Backspace on an empty field takes the last chip, as a token field should. */
    if (event.key === "Backspace" && tagDraft === "" && tags.length > 0) {
      tags = tags.slice(0, -1);
    }
  }

  async function save(publish: boolean): Promise<void> {
    if (!canSave) return;
    saving = true;
    error = "";
    saved = "";

    try {
      const response = await fetch("/api/admin/notes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: note?.id,
          body,
          persona,
          tags,
          link: link.trim() === "" ? null : link.trim(),
          publish,
        }),
      });

      const data = (await response.json()) as {
        note?: { slug: string; status: string };
        error?: unknown;
      };

      if (!response.ok) {
        error =
          typeof data.error === "string"
            ? data.error
            : "That did not save. Check the note and try again.";
        return;
      }

      if (note === null) {
        /* A new note becomes an edit of itself, so the next save updates it. */
        location.assign("/studio/posts");
        return;
      }

      saved = publish ? "Published." : "Saved as a draft.";
    } catch {
      error = "That did not save. You may be offline.";
    } finally {
      saving = false;
    }
  }

  /** Cmd or Ctrl with Enter publishes, which is the shortcut this earns. */
  function onBodyKey(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void save(true);
    }
  }
</script>

<div class="Composer">
  <div class="Composer-form">
    <fieldset class="Composer-personas">
      <legend>Post as</legend>
      {#each personas as option (option.id)}
        <label class:is-chosen={option.id === persona}>
          <input type="radio" name="persona" value={option.id} bind:group={persona} />
          <img src={option.avatar} alt="" width="28" height="28" />
          <span>{option.name}</span>
        </label>
      {/each}
    </fieldset>

    <label class="Composer-field">
      <span>Note</span>
      <textarea
        bind:value={body}
        onkeydown={onBodyKey}
        rows="10"
        placeholder="What happened?"
        aria-describedby="composer-hint"
      ></textarea>
    </label>
    <p class="Composer-hint" id="composer-hint">
      Markdown. <kbd>Ctrl</kbd> + <kbd>Enter</kbd> publishes.
    </p>

    <div class="Composer-field">
      <span id="tags-label">Topics</span>
      <div class="Composer-tags" role="group" aria-labelledby="tags-label">
        {#each tags as tag (tag)}
          <span class="StudioTag">
            {tag}
            <button type="button" onclick={() => removeTag(tag)} aria-label={`Remove ${tag}`}>
              ×
            </button>
          </span>
        {/each}
        <input
          bind:value={tagDraft}
          onkeydown={onTagKey}
          onblur={() => addTag(tagDraft)}
          placeholder="add a topic"
          aria-label="Add a topic"
        />
      </div>
      {#if suggestions.length > 0}
        <div class="Composer-suggest">
          {#each suggestions as tag (tag)}
            <button type="button" onclick={() => addTag(tag)}>#{tag}</button>
          {/each}
        </div>
      {/if}
    </div>

    <label class="Composer-field">
      <span>Link</span>
      <input
        type="url"
        bind:value={link}
        placeholder="https://… (optional)"
        aria-describedby="link-hint"
      />
    </label>
    <p class="Composer-hint" id="link-hint">
      Given one, the note's permalink points here instead of at itself.
    </p>

    <p class="StudioError" role="alert">{error}</p>
    {#if saved}<p class="Composer-saved" role="status">{saved}</p>{/if}

    <div class="Composer-actions">
      <button
        class="StudioButton"
        type="button"
        disabled={!canSave}
        onclick={() => save(false)}
      >
        Save draft
      </button>
      <button
        class="StudioButton"
        data-variant="primary"
        type="button"
        disabled={!canSave}
        onclick={() => save(true)}
      >
        {note?.status === "published" ? "Update" : "Publish"}
      </button>
    </div>
  </div>

  <div class="Composer-preview">
    <p class="Composer-previewLabel">As it will appear</p>

    <!--
      A real feed card, with the site's own classes, so the preview is the
      thing rather than a drawing of it.
    -->
    <article class="PostItem h-entry note">
      <picture class="Pic Persona">
        <img src={chosenPersona?.avatar} alt="" width="50" height="50" />
      </picture>

      <header class="inline-wrap">
        <span class="truncate">
          <span class="username p-author">{chosenPersona?.name}</span>@{chosenPersona?.handle}
        </span>
        <time class="dt-published">just now</time>
      </header>

      <div class="Tags inline-wrap">
        <span class="Tag" data-topic="note">note</span>
        {#each tags as tag (tag)}
          <span class="Tag">{tag}</span>
        {/each}
      </div>

      <section class="e-content">
        {#if previewHtml}
          {@html previewHtml}
        {:else}
          <p class="Composer-placeholder">Nothing yet.</p>
        {/if}
      </section>
    </article>
  </div>
</div>
