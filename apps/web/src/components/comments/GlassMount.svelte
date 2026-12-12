<script lang="ts" generics="P extends object">
  import { createElement, type ComponentType } from "react";
  import { createRoot, type Root } from "react-dom/client";

  /**
   * One React component of the glass kit, inside a Svelte island.
   *
   * Svelte owns the state and passes it down as props; React only draws. The
   * root is unmounted with this component, which is what stops the glass's
   * frame loop once the reader has moved on to another page.
   */
  type Props = { component: ComponentType<P>; props: P; class?: string };

  const { component, props, class: className = "" }: Props = $props();

  let host: HTMLDivElement;
  let root: Root | undefined;

  $effect(() => {
    const mounted = createRoot(host);
    root = mounted;
    return () => {
      root = undefined;
      /* React refuses to unmount a root while it is rendering one. */
      queueMicrotask(() => mounted.unmount());
    };
  });

  $effect(() => {
    root?.render(createElement(component, { ...props }));
  });
</script>

<div class={className} bind:this={host}></div>
