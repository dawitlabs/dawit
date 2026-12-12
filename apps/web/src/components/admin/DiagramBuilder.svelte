<script lang="ts">
  import type { Diagram } from "../../lib/diagram";
  import DiagramForm from "./DiagramForm.svelte";

  type Props = {
    initial: Diagram | null;
    action: string;
    ondone: (diagram: Diagram) => void;
    oncancel: () => void;
  };

  const props: Props = $props();

  function open(dialog: HTMLDialogElement): void {
    dialog.showModal();
  }
</script>

<!-- `cancel` is Escape; the dialog is removed by its parent rather than closed. -->
<dialog
  class="DiagramDialog"
  aria-labelledby="diagram-dialog-title"
  use:open
  oncancel={(event) => {
    event.preventDefault();
    props.oncancel();
  }}
>
  <h2 id="diagram-dialog-title">{props.initial ? "Edit the diagram" : "New diagram"}</h2>
  <DiagramForm {...props} />
</dialog>
