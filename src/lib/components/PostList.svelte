<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatPostDate, type Post } from '#lib/posts.js';

	let { posts }: { posts: Post[] } = $props();
</script>

{#if posts.length === 0}
	<p class="py-8 font-ui text-small text-ink-faint">
		Nothing published yet. The first one is being written.
	</p>
{:else}
	<div>
		{#each posts as post (post.slug)}
			<article class="border-b border-rule py-7 first:pt-5 last:border-b-0">
				<div class="flex flex-wrap gap-3.5 font-ui text-meta text-ink-faint">
					<span>{formatPostDate(post.date)}</span>
					<span>{post.tag}</span>
					<span>{post.minutes} min</span>
				</div>
				<h3 class="mt-2.5 text-title">
					<a href={resolve('/p/[slug]', { slug: post.slug })} class="no-underline hover:underline">
						{post.title}
					</a>
				</h3>
				<p class="mt-2.5 text-small text-ink-muted">{post.summary}</p>
			</article>
		{/each}
	</div>
{/if}
