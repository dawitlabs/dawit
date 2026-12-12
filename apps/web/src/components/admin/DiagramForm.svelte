<script lang="ts">
  import { untrack } from "svelte";
  import IconDown from "~icons/lucide/arrow-down";
  import IconUp from "~icons/lucide/arrow-up";
  import IconTrash from "~icons/lucide/trash-2";

  import {
    MAX_STEPS,
    MIN_STEPS,
    renderDiagram,
    SHAPES,
    type Diagram,
    type DiagramStep,
    type Shape,
  } from "../../lib/diagram";

  /**
   * The form a diagram is made with, beside the diagram it makes. The preview
   * is drawn by the function the published page uses, so it is that diagram.
   */
  type Props = {
    initial: Diagram | null;
    action: string;
    ondone: (diagram: Diagram) => void;
    oncancel?: () => void;
  };

  const { initial, action, ondone, oncancel }: Props = $props();

  type Row = DiagramStep & { id: number };
  let nextId = 0;
  const row = (step: DiagramStep): Row => ({ ...step, id: (nextId += 1) });
  const blank = (shape: Shape): DiagramStep => ({ shape, label: "", note: "" });

  let title = $state(untrack(() => initial?.title ?? ""));
  let steps = $state<Row[]>(
    untrack(() => (initial?.steps ?? [blank("video"), blank("grid"), blank("phone")]).map(row)),
  );

  const diagram = $derived<Diagram>({
    title: title.trim(),
    steps: steps.map(({ shape, label, note }) => ({ shape, label: label.trim(), note: note.trim() })),
  });
  const isReady = $derived(diagram.steps.every((step) => step.label !== ""));
  /* An unnamed step is shown with a stand-in, so the drawing is whole while it is being filled in. */
  const preview = $derived(
    renderDiagram({
      ...diagram,
      steps: diagram.steps.map((step, index) => ({
        ...step,
        label: step.label || `Step ${index + 1}`,
      })),
    }),
  );

  function move(index: number, by: -1 | 1): void {
    const next = [...steps];
    const [taken] = next.splice(index, 1);
    if (taken) next.splice(index + by, 0, taken);
    steps = next;
  }
</script>

<div class="DiagramForm">
  <div class="DiagramForm-fields">
    <label class="Composer-field">
      <span>Title</span>
      <input type="text" bind:value={title} maxlength="80" placeholder="The journey of a frame" />
    </label>

    <ol class="DiagramForm-steps">
      {#each steps as step, index (step.id)}
        <li>
          <fieldset>
            <legend>Step {index + 1}</legend>

            <div class="DiagramForm-pair">
              <label class="Composer-field">
                <span>Shape</span>
                <select bind:value={step.shape}>
                  {#each Object.entries(SHAPES) as [id, name] (id)}
                    <option value={id}>{name}</option>
                  {/each}
                </select>
              </label>
              <label class="Composer-field">
                <span>Label</span>
                <input type="text" bind:value={step.label} maxlength="24" placeholder="Video" />
              </label>
            </div>

            <label class="Composer-field">
              <span>Explanation, shown when tapped</span>
              <textarea bind:value={step.note} rows="2" maxlength="240"></textarea>
            </label>

            <div class="DiagramForm-move">
              <button
                type="button"
                disabled={index === 0}
                onclick={() => move(index, -1)}
                aria-label={`Move step ${index + 1} earlier`}
              >
                <IconUp aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={index === steps.length - 1}
                onclick={() => move(index, 1)}
                aria-label={`Move step ${index + 1} later`}
              >
                <IconDown aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={steps.length <= MIN_STEPS}
                onclick={() => (steps = steps.filter((other) => other.id !== step.id))}
                aria-label={`Remove step ${index + 1}`}
              >
                <IconTrash aria-hidden="true" />
              </button>
            </div>
          </fieldset>
        </li>
      {/each}
    </ol>

    <button
      type="button"
      class="StudioButton"
      disabled={steps.length >= MAX_STEPS}
      onclick={() => (steps = [...steps, row(blank("box"))])}
    >
      {steps.length >= MAX_STEPS ? `${MAX_STEPS} steps is the most that fit` : "Add a step"}
    </button>
  </div>

  <div class="DiagramForm-result">
    <p class="Composer-previewLabel">As it will appear</p>
    <!-- Every word in it is escaped by renderDiagram. -->
    {@html preview}

    <div class="Composer-actions">
      <button
        type="button"
        class="StudioButton"
        data-variant="primary"
        disabled={!isReady}
        onclick={() => ondone($state.snapshot(diagram))}
      >
        {action}
      </button>
      {#if oncancel}
        <button type="button" class="StudioButton" onclick={oncancel}>Cancel</button>
      {/if}
      {#if !isReady}<p class="Composer-saved">Give every step a label first.</p>{/if}
    </div>
  </div>
</div>
