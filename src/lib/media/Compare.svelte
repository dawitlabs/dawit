<script lang="ts">
	import { setContext, type Snippet } from 'svelte';
	import { NO_ZOOM } from './picture.js';

	let { label, children, id }: { label?: Snippet; children?: Snippet; id?: string } = $props();

	// the slider is dragged, so its images must not also be links to their own full size
	setContext(NO_ZOOM, true);

	/**
	 * img-comparison-slider is a custom element that reads its two images off the first and second
	 * slots. The slots are set before the element is defined, so it has them the moment it upgrades.
	 * Its stylesheet hides the element until then, which is why neither is imported until here:
	 * without javascript the element stays undefined and both images render one after the other.
	 */
	function enhance(node: HTMLElement) {
		const [before, after] = [...node.children];
		if (!before || !after) return;
		before.setAttribute('slot', 'first');
		after.setAttribute('slot', 'second');
		void (async () => {
			await import('img-comparison-slider/dist/styles.css');
			await import('img-comparison-slider');
		})();
	}
</script>

<figure class="figure media-compare" {id}>
	<img-comparison-slider {@attach enhance}>
		{@render children?.()}
	</img-comparison-slider>
	{#if label}
		<figcaption class="figure-caption">{@render label()}</figcaption>
	{/if}
</figure>
