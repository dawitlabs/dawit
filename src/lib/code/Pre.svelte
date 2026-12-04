<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';

	let {
		children,
		code,
		lang,
		title,
		caption,
		nocopy
	}: {
		children?: Snippet;
		code?: string;
		lang?: string;
		title?: string;
		caption?: string;
		nocopy?: boolean | string;
	} = $props();

	let status = $state<'' | 'copied' | 'failed'>('');
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		clearTimeout(timer);
		try {
			await navigator.clipboard.writeText(code ?? '');
			status = 'copied';
		} catch {
			// no clipboard outside a secure context, or the reader refused it
			status = 'failed';
		}
		timer = setTimeout(() => (status = ''), 2000);
	}

	onDestroy(() => clearTimeout(timer));
</script>

<div class="code-block" data-language={lang || undefined}>
	{#if title}<div class="code-block-title">{title}</div>{/if}
	<div class="code-block-body">
		{#if !nocopy && code !== undefined}
			<div class="code-block-actions">
				<!-- a live region is only read when it changes, so it is there from the start -->
				<span class="code-block-status" role="status" data-state={status}>
					{status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : ''}
				</span>
				<button
					type="button"
					class="code-block-copy"
					data-state={status}
					aria-label={title ? `Copy code of ${title}` : 'Copy code'}
					onclick={copy}
				>
					<svg
						viewBox="0 0 16 16"
						width="15"
						height="15"
						fill="none"
						stroke="currentColor"
						stroke-width="1.4"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						{#if status === 'copied'}
							<path d="M3.2 8.4 6.3 11.5 12.8 4.6" />
						{:else if status === 'failed'}
							<path d="M4.6 4.6 11.4 11.4M11.4 4.6 4.6 11.4" />
						{:else}
							<rect x="5.6" y="5.6" width="8.9" height="8.9" rx="1.6" />
							<path
								d="M11 5.6V3.3a1.8 1.8 0 0 0-1.8-1.8H3.3a1.8 1.8 0 0 0-1.8 1.8v5.9A1.8 1.8 0 0 0 3.3 11h2.3"
							/>
						{/if}
					</svg>
				</button>
			</div>
		{/if}
		<!--
			A panel scrolls sideways when a line is longer than it is wide, and a region that scrolls
			has to be reachable from a keyboard. The scroller is this element rather than the pre,
			because the pre comes from the highlighter and carries no attributes of ours.
		-->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="code-block-scroll" tabindex="0">{@render children?.()}</div>
	</div>
	{#if caption}<div class="code-block-caption">{caption}</div>{/if}
</div>
