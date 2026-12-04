import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Audio from './Audio.svelte';
import MarkdownImage from './MarkdownImage.svelte';
import Video from './Video.svelte';

/** what an image imported with ?enhanced gives the component */
const plate = {
	sources: {
		avif: '/assets/plate.avif 1x, /assets/plate@2x.avif 2x',
		webp: '/assets/plate.webp 1x, /assets/plate@2x.webp 2x',
		png: '/assets/plate.png 1x, /assets/plate@2x.png 2x'
	},
	img: { src: '/assets/plate.png', w: 890, h: 520 }
};

describe('a markdown image', () => {
	it('renders one source per format, with the size of the file on the img', () => {
		const { body } = render(MarkdownImage, { props: { src: plate, alt: 'A panel of icons' } });

		expect(body).toContain('type="image/avif"');
		expect(body).toContain('type="image/webp"');
		expect(body).toContain('width="890"');
		expect(body).toContain('height="520"');
	});

	it('defers the download and decodes off the main thread', () => {
		const { body } = render(MarkdownImage, { props: { src: plate, alt: 'A panel of icons' } });

		expect(body).toContain('loading="lazy"');
		expect(body).toContain('decoding="async"');
	});

	it('links to the full size file, with its size for the lightbox to open at', () => {
		const { body } = render(MarkdownImage, { props: { src: plate, alt: 'A panel of icons' } });

		expect(body).toContain('href="/assets/plate.png"');
		expect(body).toContain('data-media-width="890"');
		expect(body).toContain('data-media-height="520"');
	});

	it('renders a url src as a plain img, which is what an svg arrives as', () => {
		const { body } = render(MarkdownImage, {
			props: { src: '/assets/diagram.svg', alt: 'A diagram' }
		});

		expect(body).not.toContain('<picture');
		expect(body).toContain('src="/assets/diagram.svg"');
		expect(body).toContain('href="/assets/diagram.svg"');
	});

	it('leaves a decorative image unlinked, because the link would have no name', () => {
		const { body } = render(MarkdownImage, { props: { src: plate, alt: '' } });

		expect(body).not.toContain('<a');
		expect(body).toContain('alt=""');
	});
});

describe('a player', () => {
	it('loads the duration and nothing else until the reader asks', () => {
		const { body } = render(Video, { props: { src: '/media/clip.mp4' } });

		expect(body).toContain('preload="metadata"');
		expect(body).toContain('controls');
		expect(body).toContain('playsinline');
	});

	it('carries the caption track as the default when the author passes one', () => {
		const { body } = render(Video, {
			props: { src: '/media/clip.mp4', captions: '/media/clip.vtt' }
		});

		expect(body).toContain('kind="captions"');
		expect(body).toContain('srclang="en"');
	});

	it('puts the transcript of an audio file in its caption', () => {
		const { body } = render(Audio, {
			props: { src: '/media/talk.m4a', transcript: '/media/talk.txt' }
		});

		expect(body).toContain('href="/media/talk.txt"');
		expect(body).toContain('Transcript');
	});
});
