<script lang="ts">
	import type { Component } from 'svelte';

	type DialogComponent = Component<{ open?: boolean }>;

	let open = $state(false);
	let Dialog = $state<DialogComponent | null>(null);
	let hint = $state('\u2318K');

	$effect(() => {
		// the page is prerendered, so which modifier to name is only knowable in the reader's browser
		if (!navigator.userAgent.includes('Mac')) hint = 'Ctrl K';
	});

	async function openSearch() {
		// bits-ui and the index both arrive on the first open, so no page downloads them to sit idle
		Dialog ??= (await import('./SearchDialog.svelte')).default as unknown as DialogComponent;
		open = true;
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'k' || !(event.metaKey || event.ctrlKey)) return;
		event.preventDefault();
		void openSearch();
	}
</script>

<svelte:window {onkeydown} />

<button type="button" class="search-trigger" onclick={openSearch}>
	<svg
		viewBox="0 0 16 16"
		width="14"
		height="14"
		fill="none"
		stroke="currentColor"
		stroke-width="1.4"
		aria-hidden="true"
	>
		<circle cx="7" cy="7" r="4.6" />
		<path d="m10.4 10.4 3.1 3.1" stroke-linecap="round" />
	</svg>
	<span>Search the writing</span>
	<kbd class="search-key">{hint}</kbd>
</button>

{#if Dialog}
	{@const Rendered = Dialog}
	<Rendered bind:open />
{/if}
