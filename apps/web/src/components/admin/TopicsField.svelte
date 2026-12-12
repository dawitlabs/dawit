<script lang="ts">
  type Props = {
    tags: string[];
    /** Topics already in use, offered as suggestions rather than a fixed list. */
    knownTags: string[];
  };

  let { tags = $bindable(), knownTags }: Props = $props();

  let tagDraft = $state("");

  /** Tags not yet on this note, so the suggestion row shrinks as you use it. */
  const suggestions = $derived(knownTags.filter((tag) => !tags.includes(tag)).slice(0, 12));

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
</script>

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
