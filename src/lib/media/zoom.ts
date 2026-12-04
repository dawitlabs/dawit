import PhotoSwipeLightbox from 'photoswipe/lightbox';
import 'photoswipe/style.css';

type Item = { src: string; width: number; height: number; alt: string };

/**
 * A vector has no pixel size to respect: photoswipe never scales an image past the dimensions it
 * is given, so a 600 unit diagram would open at 600 points in the middle of a desktop screen.
 * Reporting a multiple of its box lets the lightbox scale it to the viewport, losslessly.
 */
const VECTOR_SCALE = 4;

function item(anchor: HTMLAnchorElement): Item {
	const img = anchor.querySelector('img');
	const built = { w: Number(anchor.dataset.mediaWidth), h: Number(anchor.dataset.mediaHeight) };
	const scale = built.w ? 1 : VECTOR_SCALE;
	return {
		src: anchor.href,
		width: (built.w || img?.naturalWidth || 0) * scale,
		height: (built.h || img?.naturalHeight || 0) * scale,
		alt: img?.alt ?? ''
	};
}

/**
 * Opens the full size image over the page. The set is whatever sits in the same gallery, so a
 * gallery pages through its own images and a lone figure opens by itself.
 */
export function openZoom(anchor: HTMLAnchorElement): void {
	const group = anchor.closest('[data-media-group]');
	const anchors = group
		? [...group.querySelectorAll<HTMLAnchorElement>('a[data-media-zoom]')]
		: [anchor];

	const lightbox = new PhotoSwipeLightbox({
		dataSource: anchors.map(item),
		pswpModule: () => import('photoswipe'),
		bgOpacity: 1,
		padding: { top: 24, bottom: 24, left: 16, right: 16 },
		showHideAnimationType: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'zoom'
	});
	// nothing to unbind: the lightbox holds no gallery listener, and closing destroys its own ui
	lightbox.init();
	lightbox.loadAndOpen(Math.max(anchors.indexOf(anchor), 0));
}
