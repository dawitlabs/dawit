<script lang="ts">
  /**
   * A number that rolls up to itself, for figures that arrive after the page
   * does. The Astro component of the same name renders the markup at build
   * time; this one is its twin for an island, where the value is fetched.
   *
   * The roll is the same CSS transition out of `@starting-style`, so the two
   * stay identical by sharing the stylesheet rather than the implementation.
   */
  type Props = {
    value: number;
    label?: string | undefined;
  };

  const { value, label }: Props = $props();

  const text = $derived(new Intl.NumberFormat("en-GB").format(value));
  const cells = $derived(
    [...text].map((character, index) => ({
      character,
      index,
      isDigit: character >= "0" && character <= "9",
    })),
  );

  const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
</script>

<count-up>
  <span class="visually-hidden">{label ? `${text} ${label}` : text}</span>

  <span class="count-up-odometer" aria-hidden="true">
    {#each cells as cell (cell.index)}
      {#if cell.isDigit}
        <span class="count-up-digit">
          <span class="count-up-reel" style="--n: {cell.character}; --i: {cell.index}">
            {#each DIGITS as digit (digit)}
              <span>{digit}</span>
            {/each}
          </span>
        </span>
      {:else}
        <span class="count-up-separator" style="--i: {cell.index}">{cell.character}</span>
      {/if}
    {/each}
  </span>
</count-up>
