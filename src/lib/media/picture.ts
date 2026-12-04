import type { Picture } from '@sveltejs/enhanced-img';

/**
 * What mdsvex hands a replaced img: a Picture for every raster image enhanced-img optimised, and
 * the url for everything else, an svg included.
 */
export type ImageSource = Picture | string;

/** set by a component whose own gesture owns the image, so it does not also become a zoom link */
export const NO_ZOOM = Symbol('media.no_zoom');
