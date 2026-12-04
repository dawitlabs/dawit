<script lang="ts">
	/* the only link this component renders points at the image file itself, hashed by vite.
	   resolve() takes a route id, and an asset is not a route. */
	/* eslint-disable svelte/no-navigation-without-resolve */
	import { getContext } from 'svelte';
	import { NO_ZOOM, type ImageSource } from './picture.js';

	let { src, alt = '', title }: { src: ImageSource; alt?: string; title?: string } = $props();

	const full = $derived(typeof src === 'string' ? src : src.img.src);

	/* an image with no alt text is decorative, and a comparison slider is dragged rather than
	   opened, so neither becomes a link to its own full size */
	const zoomable = $derived(alt.trim() !== '' && !getContext(NO_ZOOM));

	async function open(event: MouseEvent) {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
			return;
		}
		// read the element before awaiting: currentTarget is null once the event has finished
		const anchor = event.currentTarget as HTMLAnchorElement;
		event.preventDefault();
		const { openZoom } = await import('./zoom.js');
		openZoom(anchor);
	}
</script>

{#snippet picture()}
	{#if typeof src === 'string'}
		<img {src} {alt} {title} loading="lazy" decoding="async" />
	{:else}
		<enhanced:img {src} {alt} {title} loading="lazy" decoding="async" />
	{/if}
{/snippet}

{#if zoomable}
	<a
		class="media-zoom"
		href={full}
		data-media-zoom
		data-media-width={typeof src === 'string' ? undefined : src.img.w}
		data-media-height={typeof src === 'string' ? undefined : src.img.h}
		onclick={open}
	>
		{@render picture()}
	</a>
{:else}
	{@render picture()}
{/if}
