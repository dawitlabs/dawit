<script lang="ts">
	import { Command, Dialog } from 'bits-ui';
	import { searchPosts, type SearchResult } from './pagefind.js';

	let { open = $bindable(false) }: { open?: boolean } = $props();

	let query = $state('');
	let results = $state<SearchResult[]>([]);
	let status = $state<'loading' | 'ready' | 'failed'>('loading');
	let latest = 0;

	async function ask(term: string, request: number): Promise<void> {
		try {
			const found = await searchPosts(term);
			// a slower earlier query must not overwrite what the reader is looking at now
			if (request !== latest) return;
			results = found;
			status = 'ready';
		} catch {
			if (request !== latest) return;
			status = 'failed';
		}
	}

	$effect(() => {
		const term = query;
		const request = ++latest;
		// the index answers in single digit milliseconds, so the wait only skips keystrokes
		const timer = setTimeout(() => void ask(term, request), 120);
		return () => clearTimeout(timer);
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Portal>
		<Dialog.Overlay class="search-overlay" />
		<Dialog.Content class="search-panel" aria-describedby={undefined}>
			<Dialog.Title class="search-sr">Search the writing</Dialog.Title>
			<Command.Root shouldFilter={false} loop label="Search the writing">
				<div class="search-field">
					<svg
						viewBox="0 0 16 16"
						width="15"
						height="15"
						fill="none"
						stroke="currentColor"
						stroke-width="1.4"
						aria-hidden="true"
					>
						<circle cx="7" cy="7" r="4.6" />
						<path d="m10.4 10.4 3.1 3.1" stroke-linecap="round" />
					</svg>
					<!-- the library gives the input its combobox role but never names the list it drives -->
					<Command.Input
						bind:value={query}
						class="search-input"
						placeholder="Search the writing"
						aria-controls="search-results"
						autofocus
					/>
					<kbd class="search-key">Esc</kbd>
				</div>

				<Command.List id="search-results" class="search-list">
					{#if status === 'failed'}
						<p class="search-note">
							Search is unavailable here. The index is written when the site is built, so it is
							missing in development.
						</p>
					{:else}
						<Command.Empty class="search-note">
							{status === 'loading' ? 'Searching…' : `Nothing here matches “${query.trim()}”.`}
						</Command.Empty>
						{#each results as result (result.url)}
							<Command.LinkItem
								href={result.url}
								value={result.url}
								class="search-result"
								onSelect={() => (open = false)}
							>
								<span class="search-result-head">
									<span class="search-result-title">{result.title}</span>
									{#if result.tag}<span class="search-result-tag">{result.tag}</span>{/if}
								</span>
								<!--
									The excerpt is this site's own prose, taken from the pages the build wrote and
									escaped by the indexer, which adds the mark elements that show what matched.
								-->
								<!-- eslint-disable-next-line svelte/no-at-html-tags -->
								<span class="search-result-excerpt">{@html result.excerpt}</span>
							</Command.LinkItem>
						{/each}
					{/if}
				</Command.List>
			</Command.Root>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
