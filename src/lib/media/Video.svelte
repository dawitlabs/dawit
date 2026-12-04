<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		label,
		id,
		src,
		poster,
		captions,
		lang = 'en'
	}: {
		label?: Snippet;
		id?: string;
		src: string;
		poster?: string;
		captions?: string;
		lang?: string;
	} = $props();
</script>

<figure class="figure media-player" {id}>
	<!-- metadata only: a reader who never presses play pays for the duration, not the file -->
	<!-- svelte-ignore a11y_media_has_caption -->
	<!-- 1.2.2 covers speech, and a silent screen recording has none to caption, so the track is the
		 author's to pass; docs/gotchas.md records that a clip with speech and no captions is a bug -->
	<video {src} {poster} controls preload="metadata" playsinline>
		{#if captions}
			<track kind="captions" src={captions} srclang={lang} label="Captions" default />
		{/if}
	</video>
	{#if label}
		<figcaption class="figure-caption">{@render label()}</figcaption>
	{/if}
</figure>
