<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { site } from '#lib/site.js';

	const notFound = $derived(page.status === 404);
	const heading = $derived(notFound ? 'That page is not here' : 'Something went wrong');

	/* Only the 404 copy is shown. An unexpected error's message can carry internals, so it never reaches the page. */
	const detail = $derived(
		notFound
			? 'The link may be old, or the post may never have existed under that name.'
			: 'The page could not be rendered. Trying again often works.'
	);
</script>

<svelte:head>
	<title>{page.status} · {site.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	<div class="mx-auto max-w-[640px] px-7 pt-14 pb-20 text-center">
		<p class="font-ui text-label font-medium text-ink-faint uppercase">{page.status}</p>
		<h1 class="mt-5 text-headline">{heading}</h1>
		<p class="mt-5 text-lede text-ink-muted italic">{detail}</p>
		<p class="mt-9 font-ui text-meta">
			<a
				class="-my-1 inline-block py-1 text-ink-faint no-underline hover:underline"
				href={resolve('/')}
			>
				Everything written so far
			</a>
		</p>
	</div>
</main>
