<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		label,
		id,
		src,
		transcript
	}: { label?: Snippet; id?: string; src: string; transcript?: string } = $props();
</script>

<figure class="figure media-player" {id}>
	<audio {src} controls preload="metadata"></audio>
	{#if label || transcript}
		<figcaption class="figure-caption">
			{#if label}{@render label()}{/if}
			{#if transcript}
				<!-- a file the author put in static, not a route -->
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={transcript}>Transcript</a>
			{/if}
		</figcaption>
	{/if}
</figure>
