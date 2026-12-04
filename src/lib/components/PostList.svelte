<script lang="ts">
	import { formatPostDate, type Post } from '#lib/posts.js';

	let { posts }: { posts: Post[] } = $props();
</script>

{#if posts.length === 0}
	<p class="py-8 font-ui text-ink-faint text-small">
		Nothing published yet. The first one is being written.
	</p>
{:else}
	<div>
		{#each posts as post (post.slug)}
			<article class="border-rule border-b py-7 first:pt-5">
				<div class="flex flex-wrap gap-3.5 font-ui text-ink-faint text-meta">
					<span>{formatPostDate(post.date)}</span>
					<span>{post.tag}</span>
					<span>{post.minutes} min</span>
				</div>
				<h3 class="mt-2.5 text-title">
					<a href="/p/{post.slug}" class="no-underline hover:underline">{post.title}</a>
				</h3>
				<p class="mt-2.5 text-ink-muted text-small">{post.summary}</p>
			</article>
		{/each}
	</div>
{/if}
