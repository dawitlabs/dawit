<script lang="ts">
	import type { Path } from '$app/types';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import { captureAttribution } from '#lib/attribution.js';
	import { locales, localizeHref } from '#lib/paraglide/runtime.js';
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { site } from '#lib/site.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const canonical = $derived(page.url.origin + page.url.pathname);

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
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<div class="flex min-h-screen flex-col">
	<header class="pt-16 text-center">
		<div class="mx-auto max-w-[640px] px-7">
			<a href={resolve('/')} class="font-ui text-[0.9375rem] no-underline hover:underline">
				{site.name}
			</a>
		</div>
	</header>

	{@render children()}

	<footer class="mt-auto border-t border-rule py-8 pb-16">
		<div class="mx-auto flex max-w-[760px] flex-wrap gap-6 px-7 font-ui text-meta text-ink-faint">
			<span>{site.author}</span>
			<a href={resolve('/about')} class="no-underline hover:underline">About</a>
			<a href={resolve('/rss.xml')} class="no-underline hover:underline">RSS</a>
		</div>
	</footer>
</div>

<div style="display:none">
	{#each locales as locale (locale)}
		<a href={resolve(localizeHref(page.url.pathname, { locale }) as Path)}>{locale}</a>
	{/each}
</div>
