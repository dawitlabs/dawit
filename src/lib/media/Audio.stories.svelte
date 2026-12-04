<script module lang="ts">
	import { expect } from 'storybook/test';
	import preview from '../../../.storybook/preview';
	import tone from './examples/tone.m4a';
	import Audio from './Audio.svelte';

	const { Story } = preview.meta({ component: Audio });
</script>

<!-- Native controls in a figure. Nothing is styled beyond the width, because a reader's own
	 player is the one they already know how to use. -->
<Story
	name="Default"
	args={{ src: tone }}
	play={async ({ canvas }) => {
		const audio = canvas.getByRole('figure').querySelector('audio');
		await expect(audio).toHaveAttribute('controls', '');
		await expect(audio).toHaveAttribute('preload', 'metadata');
	}}
/>

<!-- Speech needs a transcript, and the link to it belongs in the caption. -->
<Story
	name="WithTranscript"
	args={{ src: tone, transcript: '/media/example.txt' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('link', { name: 'Transcript' })).toBeVisible();
	}}
/>
