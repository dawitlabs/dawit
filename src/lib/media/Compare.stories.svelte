<script module lang="ts">
	import { expect } from 'storybook/test';
	import preview from '../../../.storybook/preview';
	import after from '../../posts/media/ses-policy-after.svg';
	import before from '../../posts/media/ses-policy-before.svg';
	import Compare from './Compare.svelte';
	import MarkdownImage from './MarkdownImage.svelte';

	const { Story } = preview.meta({ component: Compare });
</script>

<!-- Two states of one thing, read by dragging the divider. The images are not zoom links here,
	 because the drag is what the reader is meant to do with them. -->
<Story
	name="Default"
	play={async ({ canvas }) => {
		// the attachment sets the slots before the custom element is defined, so it has them on upgrade
		const first = canvas.getByRole('img', { name: /allowing ses:SendEmail only/ });
		await expect(first).toHaveAttribute('slot', 'first');
		await expect(canvas.queryAllByRole('link')).toHaveLength(0);
	}}
>
	{#snippet template(args)}
		<Compare {...args}>
			{#snippet label()}The statement that was deployed against the one that had to be{/snippet}
			<MarkdownImage src={before} alt="An IAM statement allowing ses:SendEmail only" />
			<MarkdownImage src={after} alt="The same statement allowing both actions" />
		</Compare>
	{/snippet}
</Story>
