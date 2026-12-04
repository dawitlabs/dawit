<script module lang="ts">
	import { expect } from 'storybook/test';
	import preview from '../../../.storybook/preview';
	import clip from './examples/clip.mp4';
	import Video from './Video.svelte';

	const { Story } = preview.meta({ component: Video });
</script>

<!-- A self hosted clip. Native controls, metadata only until the reader presses play, and a
	 caption below it like any other figure. -->
<Story
	name="Default"
	args={{ src: clip }}
	play={async ({ canvas }) => {
		const video = canvas.getByRole('figure').querySelector('video');
		await expect(video).toHaveAttribute('preload', 'metadata');
		await expect(video).toHaveAttribute('controls', '');
	}}
/>

<!-- A caption file makes the speech readable, which is what 1.2.2 asks for. A clip with speech
	 and no track is a failure, not a nice to have. -->
<Story
	name="WithCaptions"
	args={{ src: clip, captions: '/media/example.vtt' }}
	play={async ({ canvas }) => {
		const track = canvas.getByRole('figure').querySelector('track');
		await expect(track).toHaveAttribute('kind', 'captions');
		await expect(track).toHaveAttribute('default', '');
	}}
/>
