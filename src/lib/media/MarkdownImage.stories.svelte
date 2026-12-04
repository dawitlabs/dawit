<script module lang="ts">
	import { expect } from 'storybook/test';
	import preview from '../../../.storybook/preview';
	import diagram from '../../posts/media/venv-shebang.svg';
	import plate from '../../stories/assets/docs.png?enhanced';
	import MarkdownImage from './MarkdownImage.svelte';

	const { Story } = preview.meta({ component: MarkdownImage });
</script>

<!-- Every markdown image in a post renders through this: a raster one arrives as a Picture, so it
	 renders a picture with an avif and a webp source, and links to its own full size. -->
<Story
	name="Raster"
	args={{ src: plate, alt: 'Documentation icons' }}
	play={async ({ canvas }) => {
		const link = canvas.getByRole('link', { name: 'Documentation icons' });
		await expect(link).toHaveAttribute('href', expect.stringContaining('.png'));
		await expect(canvas.getByRole('img', { name: 'Documentation icons' })).toHaveAttribute(
			'loading',
			'lazy'
		);
	}}
/>

<!-- An svg is already resolution independent, so enhanced-img leaves it alone and the src arrives
	 as a url. It still gets the zoom link, lazy loading and the figure around it. -->
<Story
	name="Vector"
	args={{ src: diagram, alt: 'Why a moved virtualenv exits 203' }}
	play={async ({ canvas }) => {
		await expect(
			canvas.getByRole('link', { name: 'Why a moved virtualenv exits 203' })
		).toHaveAttribute('href', expect.stringContaining('.svg'));
	}}
/>

<!-- An image with no alt text is decorative. It is not announced and it is not a link, because
	 there is nothing to name the link with. -->
<Story
	name="Decorative"
	args={{ src: plate, alt: '' }}
	play={async ({ canvas }) => {
		await expect(canvas.queryAllByRole('link')).toHaveLength(0);
		await expect(canvas.queryAllByRole('img')).toHaveLength(0);
	}}
/>
