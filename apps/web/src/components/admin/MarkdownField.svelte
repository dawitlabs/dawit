<script lang="ts">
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
  import { diagramBlock, findDiagrams, type Diagram } from "../../lib/diagram";
  import { type ChatTrace, findChatTraces } from "../../lib/chat-traces";
  import { findLooseCode, fixLooseCode } from "../../lib/loose-code";
  import { markdownFromClipboard } from "../../lib/paste";
  import DiagramBuilder from "./DiagramBuilder.svelte";
  import SlashMenu from "./SlashMenu.svelte";

  /**
   * The Markdown box notes and articles are both written in: the block menu on
   * a slash, uploads by drop, paste or button, and diagrams.
   */
  type Props = {
    value: string;
    label: string;
    placeholder: string;
    rows?: number;
    /** Cmd or Ctrl with Enter. */
    onpublish: () => void;
  };

  let { value = $bindable(), label, placeholder, rows = 10, onpublish }: Props = $props();

  /* The diagram being built: the stretch of text it replaces, empty for a new one. */
  let building = $state<{ start: number; end: number; diagram: Diagram | null } | null>(null);
  const diagrams = $derived(findDiagrams(value));
  const looseCode = $derived(findLooseCode(value));
  const chatTraces = $derived(findChatTraces(value));
  const leftovers = $derived(chatTraces.filter(({ kind }) => kind === "leftover"));
  const habits = $derived(chatTraces.filter(({ kind }) => kind === "habit"));

  /** Selects it in the text. Focus has to arrive after the selection for the box to scroll there. */
  function showTrace({ start, end }: ChatTrace): void {
    field?.blur();
    field?.setSelectionRange(start, end);
    field?.focus();
  }

  function startDiagram(): void {
    const at = field?.selectionStart ?? value.length;
    building = { start: at, end: at, diagram: null };
  }

  function placeDiagram(diagram: Diagram): void {
    if (!building) return;
    const before = value.slice(0, building.start);
    const after = value.slice(building.end);
    /* A fence only counts at the start of a line, with a blank line around it. */
    const lead = before === "" || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const trail = after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
    const text = building.diagram ? diagramBlock(diagram) : lead + diagramBlock(diagram) + trail;
    value = before + text + after;
    const at = building.start + text.length;
    building = null;
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(at, at);
    });
  }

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
    slashAt === -1 ? "" : value.slice(slashAt + 1, field?.selectionStart ?? slashAt + 1),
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
      value = value.slice(0, slashAt) + value.slice(end);
      const at = slashAt;
      closeSlash();
      requestAnimationFrame(() => field?.setSelectionRange(at, at));
      openPicker(block.pick);
      return;
    }
    if ("builds" in block) {
      value = value.slice(0, slashAt) + value.slice(end);
      const at = slashAt;
      closeSlash();
      building = { start: at, end: at, diagram: null };
      return;
    }
    const { text, caret } = block.insert();
    value = value.slice(0, slashAt) + text + value.slice(end);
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
    value = value.slice(0, start) + text + value.slice(end);
    const at = start + text.length;
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(at, at);
    });
  }

  let uploading = $state(0);
  let uploadError = $state("");

  /**
   * Drag a file in, or paste one, and it is stored and written into the text.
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
    const html = event.clipboardData?.getData("text/html") ?? "";
    const text = event.clipboardData?.getData("text/plain") ?? "";
    /* A file only when there is no text with it: a copied table brings a picture of itself. */
    if (files.length > 0 && text === "") {
      event.preventDefault();
      void upload(files);
      return;
    }
    if (html === "") return;
    event.preventDefault();
    void pasteFormatted(html, text);
  }

  async function pasteFormatted(html: string, text: string): Promise<void> {
    const markdown = await markdownFromClipboard(html, text).catch(() => null);
    field?.focus();
    /* Deprecated and irreplaceable: it is the only insertion that Ctrl+Z can take back. */
    if (!document.execCommand("insertText", false, markdown ?? text)) insertAtCaret(markdown ?? text);
  }

  function onBodyInput(): void {
    if (field === undefined) return;
    const at = field.selectionStart;

    if (slashAt !== -1) {
      /* A space ends it, the way it does in Notion, and so does deleting
         back past the slash that opened it. */
      if (at <= slashAt || value.slice(slashAt, at).includes(" ")) closeSlash();
      else slashIndex = 0;
      return;
    }

    /* Only at the start of a line or after a space, so a URL cannot open it. */
    const typed = value[at - 1];
    const before = at >= 2 ? value[at - 2] : "\n";
    if (typed === "/" && (before === undefined || before === "\n" || before === " ")) {
      slashAt = at - 1;
      slashIndex = 0;
      slashPoint = caretPoint(field);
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
      onpublish();
    }
  }
</script>

  <label class="Composer-field">
    <span>{label}</span>
    <textarea
      bind:this={field}
      bind:value
      onkeydown={onBodyKey}
      oninput={onBodyInput}
      onblur={closeSlash}
      ondragover={(event) => event.preventDefault()}
      ondrop={onDrop}
      onpaste={onPaste}
      {rows}
      {placeholder}
      aria-describedby="composer-hint"
    ></textarea>
  </label>
  <p class="Composer-hint" id="composer-hint">
    Markdown. <kbd>/</kbd> inserts a block. Drop, paste or upload images and video.
    <kbd>Ctrl</kbd> + <kbd>Enter</kbd> publishes.
  </p>

  {#snippet traces(list: ChatTrace[])}
  <ul>
    {#each list.slice(0, 6) as trace (`${trace.start}:${trace.what}`)}
      <li>
        <span>{trace.what}: <q>{trace.text}</q></span>
        <button type="button" onclick={() => showTrace(trace)}>Show me</button>
      </li>
    {/each}
    {#if list.length > 6}<li>and {list.length - 6} more</li>{/if}
  </ul>
{/snippet}

{#if leftovers.length > 0}
  <div class="EditorNotice" data-tone="warning" role="status">
    <p><strong>Left over from a chat.</strong> Take these out before you publish:</p>
    {@render traces(leftovers)}
  </div>
{/if}

{#if habits.length > 0}
  <div class="EditorNotice" role="status">
    <p><strong>May read as AI.</strong> Only a hint. Keep what you meant:</p>
    {@render traces(habits)}
  </div>
{/if}

{#if looseCode.length > 0}
  <div class="EditorNotice" role="status">
    <p>
      {looseCode.length === 1 ? "This looks" : `These ${looseCode.length} look`} like code or a table,
      but {looseCode.length === 1 ? "is" : "are"} not in a block, so readers will see it as ordinary
      text:
    </p>
    <ul>
      {#each looseCode.slice(0, 4) as block (block.start)}
        <li><code>{block.preview}</code></li>
      {/each}
      {#if looseCode.length > 4}<li>and {looseCode.length - 4} more</li>{/if}
    </ul>
    <button
      type="button"
      class="StudioButton"
      onclick={() => (value = fixLooseCode(value, looseCode))}
    >
      {looseCode.length === 1 ? "Put it in a block" : "Put them in blocks"}
    </button>
  </div>
{/if}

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
    <button type="button" class="StudioButton" onclick={startDiagram}>Add a diagram</button>
    {#each diagrams as range, index (index)}
      <button type="button" class="StudioButton" onclick={() => (building = range)}>
        Edit diagram: {range.diagram.title || `number ${index + 1}`}
      </button>
    {/each}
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

{#if building}
  <DiagramBuilder
    initial={building.diagram}
    action={building.diagram ? "Save diagram" : "Insert diagram"}
    ondone={placeDiagram}
    oncancel={() => (building = null)}
  />
{/if}
