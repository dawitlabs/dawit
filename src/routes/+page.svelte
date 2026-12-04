<script lang="ts">
	import { resolve } from '$app/paths';
	import PostList from '#lib/components/PostList.svelte';
	import Search from '#lib/search/Search.svelte';
	import { site } from '#lib/site.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={site.title} />
	<meta property="og:description" content={site.description} />
</svelte:head>

<div class="mx-auto max-w-[640px] px-7 pt-6 text-center">
	<h1 class="text-display">
		I write down what broke, <em class="italic">so the next session</em> does not pay for it twice.
	</h1>
	<p class="mt-6 text-lede text-ink-muted">{site.promise}</p>
	<p class="mt-3.5 text-small text-ink-faint italic">{site.cadence}</p>
</div>

<div class="mx-auto mt-10 max-w-[430px] px-7 text-center">
	<a
		href={resolve('/rss.xml')}
		class="-my-1 inline-block py-1 font-ui text-meta decoration-ink underline-offset-4"
	>
		Follow by RSS
	</a>

	<Search />
</div>

<hr class="mx-auto my-19 w-30 border-t border-rule" />

<section class="mx-auto max-w-[640px] px-7 pb-5">
	<h2 class="font-ui text-label font-medium text-ink-faint uppercase">Writing</h2>
	<PostList posts={data.posts} />
</section>
