<script lang="ts">
	import PostList from '#lib/components/PostList.svelte';
	import { posts } from '#lib/posts.js';
	import { site } from '#lib/site.js';
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={site.title} />
	<meta property="og:description" content={site.description} />
</svelte:head>

<main>
	<div class="mx-auto max-w-[640px] px-7 pt-6 text-center">
		<h1 class="text-display">
			I write down what broke, <em class="italic">so the next session</em> does not pay for it twice.
		</h1>
		<p class="mt-6 text-ink-muted text-lede">{site.promise}</p>
		<p class="mt-3.5 text-ink-faint text-small italic">{site.cadence}</p>
	</div>

	<div class="mx-auto mt-10 max-w-[430px] px-7 text-center">
		<a href="/rss.xml" class="font-ui text-meta underline underline-offset-4">Follow by RSS</a>
	</div>

	<hr class="mx-auto my-19 w-30 border-rule border-t" />

	<section class="mx-auto max-w-[640px] px-7 pb-5">
		<h2 class="font-medium font-ui text-ink-faint text-label uppercase">Writing</h2>
		<PostList {posts} />
	</section>
</main>
