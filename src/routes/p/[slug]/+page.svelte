<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatPostDate, postComponent } from '#lib/posts.js';
	import { jsonLd } from '#lib/seo.js';
	import { site } from '#lib/site.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const Post = $derived(postComponent(data.post.slug));

	const articleLd = $derived(
		jsonLd({
			'@context': 'https://schema.org',
			'@type': 'BlogPosting',
			headline: data.post.title,
			description: data.post.summary,
			datePublished: data.post.date,
			keywords: data.post.tag,
			author: { '@type': 'Person', name: site.author },
			mainEntityOfPage: `${site.origin}/p/${data.post.slug}`
		})
	);
</script>

<svelte:head>
	<title>{data.post.title} · {site.name}</title>
	<meta name="description" content={data.post.summary} />
	<meta property="og:type" content="article" />
	<meta property="og:title" content={data.post.title} />
	<meta property="og:description" content={data.post.summary} />
	<meta property="article:published_time" content={data.post.date} />
	<meta property="article:tag" content={data.post.tag} />
	<!-- jsonLd() escapes `<`, so no value in the payload can close this script tag -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html `<script type="application/ld+json">${articleLd}</script>`}
</svelte:head>

<main>
	<article class="pt-14">
		<header class="mx-auto max-w-[640px] px-7 text-center">
			<p class="font-ui text-label font-medium text-ink-faint uppercase">{data.post.tag}</p>
			<h1 class="mt-5 text-headline">{data.post.title}</h1>
			<p class="mt-5 text-lede text-ink-muted italic">{data.post.summary}</p>
			<p class="mt-7 font-ui text-meta text-ink-faint">
				{site.author} · {formatPostDate(data.post.date)} · {data.post.minutes} min
			</p>
		</header>

		<div class="reading dropcap mx-auto mt-13 max-w-[640px] px-7">
			{#if Post}
				<Post />
			{/if}
		</div>

		<p class="mt-14 text-center text-ink-faint">※</p>

		<section class="mt-16 border-t border-rule py-11">
			<div class="mx-auto max-w-[640px] px-7 text-center">
				<p class="font-ui text-meta">
					<a
						class="-my-1 inline-block py-1 text-ink-faint no-underline hover:underline"
						href={resolve('/')}
					>
						Everything else written
					</a>
				</p>
			</div>
		</section>
	</article>
</main>
