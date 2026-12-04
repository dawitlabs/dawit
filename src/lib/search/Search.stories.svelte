<script module lang="ts">
	import { expect, within } from 'storybook/test';
	import preview from '../../../.storybook/preview';
	import Search from './Search.svelte';

	const { Story } = preview.meta({ component: Search });
</script>

<!-- The field as a reader meets it on the index: a magnifier, what it searches, and the key that
	 opens it. The dialog, the library behind it and the index are all still undownloaded here. -->
<Story
	name="Default"
	play={async ({ canvas }) => {
		const button = canvas.getByRole('button');
		await expect(button).toHaveTextContent('Search the writing');
		await expect(canvas.queryByRole('dialog')).toBeNull();
	}}
/>

<!--
	Storybook serves no search index, which is exactly the state a reader meets when the index
	cannot be fetched: the dialog opens, takes the typing, and says plainly that search is
	unavailable rather than leaving an empty list that looks like no results.
-->
<Story
	name="WithoutAnIndex"
	play={async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button'));

		// the dialog is portalled to the body, outside the story's own canvas
		const body = within(document.body);
		const note = await body.findByText(/Search is unavailable/, undefined, { timeout: 5000 });
		await expect(note).toBeVisible();
		await expect(body.getByPlaceholderText('Search the writing')).toHaveFocus();
	}}
/>
