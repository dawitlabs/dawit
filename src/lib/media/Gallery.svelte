<script lang="ts">
	import type { Snippet } from 'svelte';

	let { label, children, id }: { label?: Snippet; children?: Snippet; id?: string } = $props();

	let dragging = $state(false);

	/**
	 * Embla takes the row over once it has loaded. Until then, and when it never runs, the row is a
	 * scroll snapping strip the reader can swipe, scroll or tab into, so every image is reachable
	 * without javascript. Reduced motion keeps the native scroll, which has no animation of its own.
	 */
	function enhance(node: HTMLElement) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let action: { destroy?: () => void } | undefined;
		let detached = false;
		void (async () => {
			const { default: embla } = await import('embla-carousel-svelte');
			if (detached) return;
			action = embla(node, {
				options: { align: 'start', containScroll: 'trimSnaps' },
				plugins: []
			});
			dragging = true;
		})();
		return () => {
			detached = true;
			dragging = false;
			action?.destroy?.();
		};
	}
</script>

<figure class="figure media-gallery" {id} data-media-group>
	<!-- a strip that scrolls has to be reachable by keyboard, or its images are unreachable without
		 a pointer: this is the pattern axe's scrollable-region-focusable asks for, and the group has
		 a name so a screen reader says what it is before reading its way in -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="media-gallery-viewport"
		class:media-gallery-dragging={dragging}
		role="group"
		aria-label="Image gallery"
		tabindex="0"
		{@attach enhance}
	>
		<div class="media-gallery-track">
			{@render children?.()}
		</div>
	</div>
	{#if label}
		<figcaption class="figure-caption">{@render label()}</figcaption>
	{/if}
</figure>
