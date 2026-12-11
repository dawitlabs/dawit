<script lang="ts">
  /**
   * The composer's block menu, in Notion's shape: grouped rows, the shortcut
   * on the right, a filter the caret is already in, and escape on the footer.
   *
   * Presentation only. The textarea owns the keyboard, because the menu never
   * takes focus: the query is typed into the note itself after the slash, the
   * way Notion does it, so moving focus here would break the typing that
   * drives the filter.
   */
  import type { Block } from "../../lib/blocks";

  type Props = {
    items: Block[];
    index: number;
    x: number;
    y: number;
    query: string;
    onpick: (block: Block) => void;
  };

  const { items, index, x, y, query, onpick }: Props = $props();

  /* Groups in the order they first appear, so the catalogue decides it. */
  const groups = $derived(
    items.reduce<{ name: string; blocks: Block[] }[]>((all, block) => {
      const existing = all.find((group) => group.name === block.group);
      if (existing) existing.blocks.push(block);
      else all.push({ name: block.group, blocks: [block] });
      return all;
    }, []),
  );
</script>

<div class="BlockMenu" style={`--x:${x}px; --y:${y}px`} role="presentation">
  {#if items.length === 0}
    <p class="BlockMenu__none">No block matches “{query}”.</p>
  {:else}
    <ul class="BlockMenu__list" role="listbox" aria-label="Insert a block">
      {#each groups as group (group.name)}
        <li class="BlockMenu__group" role="presentation">{group.name}</li>
        {#each group.blocks as block (block.id)}
          <li role="presentation">
            <button
              type="button"
              role="option"
              aria-selected={items[index]?.id === block.id}
              class:is-active={items[index]?.id === block.id}
              onmousedown={(event) => {
                /* mousedown, not click: click would blur the textarea first
                   and the caret this inserts at would already be gone. */
                event.preventDefault();
                onpick(block);
              }}
            >
              <span class="BlockMenu__label">{block.label}</span>
              <span class="BlockMenu__hint">{block.hint}</span>
            </button>
          </li>
        {/each}
      {/each}
    </ul>
  {/if}
  <p class="BlockMenu__footer"><span>Close menu</span> <kbd>esc</kbd></p>
</div>
