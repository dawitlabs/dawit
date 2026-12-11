<script lang="ts">
  import { untrack } from "svelte";

  import {
    type Block,
    filterBlocks,
    IMAGE_TYPES,
    type MediaPick,
    mediaMarkup,
    type Upload,
    VIDEO_TYPES,
  } from "../../lib/blocks";
  import { caretPoint } from "../../lib/caret";
  import SlashMenu from "./SlashMenu.svelte";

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
  /*
   * The slash menu's state. `slashAt` is where the slash itself sits, so the
   * query is whatever has been typed after it and picking a block can replace
   * both in one edit.
   */
  let field = $state<HTMLTextAreaElement | undefined>();
  let slashAt = $state(-1);
  let slashPoint = $state({ x: 0, y: 0 });
  let slashIndex = $state(0);

  const slashQuery = $derived(
    slashAt === -1 ? "" : body.slice(slashAt + 1, field?.selectionStart ?? slashAt + 1),
  );
  const slashItems = $derived(slashAt === -1 ? [] : filterBlocks(slashQuery));
  const slashOpen = $derived(slashAt !== -1);

  function closeSlash(): void {
    slashAt = -1;
    slashIndex = 0;
  }

  /**
   * Replaces the slash and everything typed after it with the block. A media
   * block removes the slash and opens the file picker instead: what lands in
   * the note is the uploaded file, never a URL typed by hand.
   */
  function pick(block: Block): void {
    if (field === undefined || slashAt === -1) return;
    const end = field.selectionStart;
    if ("pick" in block) {
      body = body.slice(0, slashAt) + body.slice(end);
      const at = slashAt;
      closeSlash();
      requestAnimationFrame(() => field?.setSelectionRange(at, at));
      openPicker(block.pick);
      return;
    }
    const { text, caret } = block.insert();
    body = body.slice(0, slashAt) + text + body.slice(end);
    const at = slashAt + caret;
    closeSlash();
    /* After Svelte has written the new value back into the field. */
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(at, at);
    });
  }

  /** Splices text in at the caret and leaves the caret after it. */
  function insertAtCaret(text: string): void {
    if (field === undefined) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    body = body.slice(0, start) + text + body.slice(end);
    const at = start + text.length;
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(at, at);
    });
  }

  let uploading = $state(0);
  let uploadError = $state("");

  /**
   * Drag a file in, or paste one, and it is stored and written into the note.
   *
   * Each upload is its own request rather than one batch: a batch fails whole
   * when one file is the wrong type, and the three that were fine would have
   * to be dropped again.
   */
  async function upload(files: File[], options = { carousel: false }): Promise<void> {
    const wanted = files.filter((file) => file.type.startsWith("image/") || file.type.startsWith("video/"));
    if (wanted.length === 0) return;

    uploadError = "";
    uploading += wanted.length;
    const stored: Upload[] = [];
    /* One at a time, so the files land in the note in the order they were given. */
    for (const file of wanted) {
      try {
        const sending = new FormData();
        sending.append("file", file);
        const response = await fetch("/api/admin/media", { method: "POST", body: sending });
        const payload = (await response.json()) as { url?: string; type?: string; error?: string };
        if (!response.ok || !payload.url) {
          uploadError = payload.error ?? "That upload failed.";
          continue;
        }
        stored.push({ url: payload.url, type: payload.type ?? file.type });
      } catch {
        uploadError = "That upload could not reach the server.";
      } finally {
        uploading -= 1;
      }
    }
    if (stored.length > 0) insertAtCaret(mediaMarkup(stored, options));
  }

  let picker = $state<HTMLInputElement | undefined>();
  let pickCarousel = false;

  /** The upload button and the media blocks both open the same hidden input. */
  function openPicker(choice: MediaPick): void {
    if (picker === undefined) return;
    picker.accept = choice.accept;
    picker.multiple = choice.multiple;
    pickCarousel = choice.carousel;
    picker.click();
  }

  function onPicked(): void {
    const files = [...(picker?.files ?? [])];
    /* Cleared so choosing the same file twice still fires a change. */
    if (picker) picker.value = "";
    void upload(files, { carousel: pickCarousel });
  }

  function onDrop(event: DragEvent): void {
    const files = [...(event.dataTransfer?.files ?? [])];
    if (files.length === 0) return;
    event.preventDefault();
    void upload(files);
  }

  function onPaste(event: ClipboardEvent): void {
    const files = [...(event.clipboardData?.files ?? [])];
    if (files.length === 0) return;
    /* Only when the clipboard really holds a file; pasted text is untouched. */
    event.preventDefault();
    void upload(files);
  }

  function onBodyInput(): void {
    if (field === undefined) return;
    const at = field.selectionStart;

    if (slashAt !== -1) {
      /* A space ends it, the way it does in Notion, and so does deleting
         back past the slash that opened it. */
      if (at <= slashAt || body.slice(slashAt, at).includes(" ")) closeSlash();
      else slashIndex = 0;
      return;
    }

    /* Only at the start of a line or after a space, so a URL cannot open it. */
    const typed = body[at - 1];
    const before = at >= 2 ? body[at - 2] : "\n";
    if (typed === "/" && (before === undefined || before === "\n" || before === " ")) {
      slashAt = at - 1;
      slashIndex = 0;
      slashPoint = caretPoint(field);
    }
  }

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
    /* The menu takes the keys it needs first; everything else reaches the
       note, because the query is typed into the note itself. */
    if (slashOpen) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeSlash();
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        const total = slashItems.length;
        if (total > 0) slashIndex = (slashIndex + step + total) % total;
        return;
      }
      if (event.key === "Enter" && !event.metaKey && !event.ctrlKey) {
        const chosen = slashItems[slashIndex];
        if (chosen !== undefined) {
          event.preventDefault();
          pick(chosen);
          return;
        }
      }
    }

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
        bind:this={field}
        bind:value={body}
        onkeydown={onBodyKey}
        oninput={onBodyInput}
        onblur={closeSlash}
        ondragover={(event) => event.preventDefault()}
        ondrop={onDrop}
        onpaste={onPaste}
        rows="10"
        placeholder="What happened? Press / to insert"
        aria-describedby="composer-hint"
      ></textarea>
    </label>
    <p class="Composer-hint" id="composer-hint">
      Markdown. <kbd>/</kbd> inserts a block. Drop, paste or upload images and video.
      <kbd>Ctrl</kbd> + <kbd>Enter</kbd> publishes.
    </p>

    <div class="Composer-media">
      <button
        type="button"
        class="StudioButton"
        onclick={() => openPicker({ accept: `${IMAGE_TYPES},${VIDEO_TYPES}`, multiple: true, carousel: false })}
      >
        Upload image or video
      </button>
      <button
        type="button"
        class="StudioButton"
        onclick={() => openPicker({ accept: IMAGE_TYPES, multiple: true, carousel: true })}
      >
        Upload a carousel
      </button>
      <input
        bind:this={picker}
        class="visually-hidden"
        type="file"
        tabindex="-1"
        aria-hidden="true"
        onchange={onPicked}
      />
    </div>

    {#if uploading > 0}
      <p class="Composer-upload" role="status">
        Uploading {uploading}
        {uploading === 1 ? "file" : "files"}…
      </p>
    {/if}
    {#if uploadError}
      <p class="Composer-upload Composer-upload--failed" role="alert">{uploadError}</p>
    {/if}

    {#if slashOpen}
      <SlashMenu
        items={slashItems}
        index={slashIndex}
        x={slashPoint.x}
        y={slashPoint.y}
        query={slashQuery}
        onpick={pick}
      />
    {/if}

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
