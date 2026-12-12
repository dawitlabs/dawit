<script lang="ts">
  import { diagramBlock, findDiagrams, type Diagram } from "../../lib/diagram";
  import DiagramForm from "./DiagramForm.svelte";

  /** The builder on its own page, for a diagram that goes somewhere by hand. */
  let source = $state("");
  let initial = $state.raw<Diagram | null>(null);
  let block = $state("");
  let isCopied = $state(false);
  let error = $state("");

  function load(): void {
    const found = findDiagrams(source.trim())[0];
    error = found ? "" : "That is not a diagram block. It starts with ```diagram and ends with ```.";
    if (found) initial = found.diagram;
  }

  async function copy(diagram: Diagram): Promise<void> {
    block = diagramBlock(diagram);
    try {
      await navigator.clipboard.writeText(block);
      isCopied = true;
    } catch {
      /* Refused, or not a secure page: the block is shown below to copy by hand. */
      isCopied = false;
    }
  }
</script>

{#key initial}
  <DiagramForm {initial} action="Copy diagram" ondone={(diagram) => void copy(diagram)} />
{/key}

{#if block}
  <section class="DiagramForm-block">
    <p role="status">
      {isCopied ? "Copied. Paste it on its own line in the article." : "Copy this into the article:"}
    </p>
    <pre>{block}</pre>
  </section>
{/if}

<details class="DiagramForm-load">
  <summary>Edit a diagram you already have</summary>
  <label class="Composer-field">
    <span>Paste its block</span>
    <textarea bind:value={source} rows="5"></textarea>
  </label>
  <button type="button" class="StudioButton" disabled={source.trim() === ""} onclick={load}>
    Open it
  </button>
  <p class="StudioError" role="alert">{error}</p>
</details>
