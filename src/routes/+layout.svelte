<script lang="ts">
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import { captureAttribution } from '#lib/attribution.js';
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { site } from '#lib/site.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const canonical = $derived(site.origin + page.url.pathname);

	$effect(() => {
		const { cleaned } = captureAttribution(new URL(page.url.href));
		// cleaned is this page's own URL with the attribution parameters removed, so it is
		// already a resolved route; resolve() takes a route id and cannot express it.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		if (cleaned) void replaceState(cleaned, {});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="alternate" type="application/rss+xml" title={site.name} href="/rss.xml" />
	<link rel="canonical" href={canonical} />
	<meta property="og:site_name" content={site.name} />
	<meta property="og:url" content={canonical} />
	<meta name="twitter:card" content="summary" />
</svelte:head>

<a class="skip-link" href="#content">Skip to the writing</a>

{#if navigating.to}
	<!-- SvelteKit announces the route change itself, so this is the visual half only -->
	<div class="nav-progress" aria-hidden="true"></div>
{/if}

<div class="flex min-h-screen flex-col">
	<header class="pt-16 text-center">
		<div class="mx-auto max-w-[640px] px-7">
			<a href={resolve('/')} class="-my-1 inline-block py-1 font-ui text-[0.9375rem] no-underline">
				{site.name}
			</a>
		</div>
	</header>

	<!-- the layout owns the landmark so every route has exactly one, and the skip link one target -->
	<main id="content" tabindex="-1">
		{@render children()}
	</main>

	<footer class="mt-auto border-t border-rule py-8 pb-16">
		<div class="mx-auto flex max-w-[640px] flex-wrap gap-6 px-7 font-ui text-meta text-ink-faint">
			<span>{site.author}</span>
			<nav aria-label="Site" class="flex flex-wrap gap-6">
				<a href={resolve('/about')} class="-my-1 inline-block py-1"> About </a>
				<a href={resolve('/rss.xml')} class="-my-1 inline-block py-1"> RSS </a>
			</nav>
		</div>
	</footer>
</div>
