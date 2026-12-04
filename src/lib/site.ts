/**
 * `origin` is the one trusted production origin. Every canonical URL, feed link and sitemap entry
 * is built from it rather than from the request, so a preview host cannot brand itself as a
 * competing copy of the site. It is also `kit.paths.origin` in `vite.config.ts`, which makes it
 * the value of `url.origin` while prerendering and the trusted origin for CSRF checks.
 */
export const site = {
	origin: 'https://dawit.dev',
	name: 'Dawit Worku',
	author: 'Dawit Worku',
	title: 'Dawit Worku',
	description: 'Measured notes on shipping software, and the things that broke first.',
	promise:
		'I ship production SaaS, and I write down what broke so the next session does not pay for it twice. Measured values, never guessed ones.',
	cadence: 'New writing when something is worth the page.'
} as const;
