<script module lang="ts">
	import { expect } from 'storybook/test';
	import preview from '../../../.storybook/preview';
	import docs from '../../stories/assets/docs.png?enhanced';
	import testing from '../../stories/assets/testing.png?enhanced';
	import theming from '../../stories/assets/theming.png?enhanced';
	import Gallery from './Gallery.svelte';
	import MarkdownImage from './MarkdownImage.svelte';

	const { Story } = preview.meta({ component: Gallery });
</script>

<!-- A series of images as one strip. Embla drives the drag once it loads; before that, and with
	 javascript off, the strip still scrolls, snaps and takes keyboard focus. -->
<Story
	name="Default"
	play={async ({ canvas }) => {
		const strip = canvas.getByRole('group', { name: 'Image gallery' });
		await expect(strip).toHaveAttribute('tabindex', '0');
		await expect(canvas.getAllByRole('link')).toHaveLength(3);
		await expect(canvas.getByText('Three plates, one strip')).toBeVisible();
	}}
>
	{#snippet template(args)}
		<Gallery {...args}>
			{#snippet label()}Three plates, one strip{/snippet}
			<MarkdownImage src={docs} alt="Documentation icons" />
			<MarkdownImage src={theming} alt="Theming icons" />
			<MarkdownImage src={testing} alt="Testing icons" />
		</Gallery>
	{/snippet}
</Story>

<!-- Without a caption the figure has no figcaption at all, rather than an empty one. -->
<Story
	name="NoCaption"
	play={async ({ canvas }) => {
		await expect(canvas.getAllByRole('link')).toHaveLength(2);
	}}
>
	{#snippet template(args)}
		<Gallery {...args}>
			<MarkdownImage src={docs} alt="Documentation icons" />
			<MarkdownImage src={theming} alt="Theming icons" />
		</Gallery>
	{/snippet}
</Story>
