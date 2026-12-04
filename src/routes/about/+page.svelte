<script lang="ts">
	import { resolve } from '$app/paths';
	import { site } from '#lib/site.js';

	const description = 'Who writes this, and how the notes get made.';
</script>

<svelte:head>
	<title>About · {site.name}</title>
	<meta name="description" content={description} />
	<meta property="og:type" content="profile" />
	<meta property="og:title" content="About · {site.name}" />
	<meta property="og:description" content={description} />
</svelte:head>

<main>
	<article class="pt-14">
		<header class="mx-auto max-w-[640px] px-7 text-center">
			<p class="font-ui text-label font-medium text-ink-faint uppercase">About</p>
			<h1 class="mt-5 text-headline">Who writes this</h1>
		</header>

		<div class="reading mx-auto mt-13 max-w-[640px] px-7">
			<p>
				Full stack product engineer. I ship production SaaS, mostly SvelteKit and Next on Vercel
				with Postgres behind it.
			</p>
			<p>
				Everything here started as a note written the day something broke. A permission that covered
				half a code path, a commit that took more of a file than I staged, a cap I removed that
				turned out to be the only thing holding two numbers together. Writing them down is the
				cheapest way I know to stop paying for the same hour twice.
			</p>
			<h2>How the notes get made</h2>
			<p>
				Measured values, never guessed ones. If a claim is about a limit, a version or a price, it
				gets checked against the thing itself before it goes on the page. Where I am not sure, the
				note says so instead of sounding confident.
			</p>
			<h2>Elsewhere</h2>
			<p>
				There is an <a href={resolve('/rss.xml')}>RSS feed</a>. That is the whole distribution
				strategy.
			</p>
		</div>
	</article>
</main>
