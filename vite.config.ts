import { svelteDevtools } from '@sveltejs/vite-devtools-svelte';
import { link_check } from '@mdsvex/plugin-link-check';
import { page_data } from '@mdsvex/plugin-page-data';
import { numbering } from '@mdsvex/plugin-numbering';
import { citations } from '@mdsvex/plugin-citations';
import { references } from '@mdsvex/plugin-references';
import { external_links } from '@mdsvex/plugin-external-links';
import { toc } from '@mdsvex/plugin-toc';
import { anchors } from '@mdsvex/plugin-anchors';
import { figures } from '@mdsvex/plugin-figures';
import { embeds } from '@mdsvex/plugin-embeds';
import { diagram } from '@mdsvex/plugin-diagram';
import { code_blocks } from '@mdsvex/plugin-code-blocks';
import { emoji } from '@mdsvex/plugin-emoji';
import { tabs } from '@mdsvex/plugin-tabs';
import { steps } from '@mdsvex/plugin-steps';
import { elements } from '@mdsvex/plugin-elements';
import { callouts } from '@mdsvex/plugin-callouts';
import { mdsvex } from 'mdsvex';
import { enhancedImages } from '@sveltejs/enhanced-img';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { site } from './src/lib/site.js';

export default defineConfig({
	plugins: [
		svelteDevtools(),
		mdsvex({
			heading_ids: true,
			unwrap_images: true,
			/* explicit, because the picture a post renders depends on it: every relative markdown
			   image is imported, and enhancedImages() below turns each raster one into a picture
			   with an avif and a webp source. { enhanced: true } fails the build if that plugin
			   ever goes, rather than quietly serving the original file. */
			import_images: { enhanced: true },
			// the media components in src/lib/media replace the img element and add the directives
			components: ['#lib/markdown.ts'],
			plugins: [
				callouts(),
				elements(),
				steps(),
				tabs(),
				emoji(),
				// its stylesheet would travel with the lazily imported post body, so layout.css owns it
				code_blocks({ css: false }),
				diagram(),
				embeds({ css: false }),
				figures({ css: false }),
				anchors(),
				toc(),
				external_links(),
				references(),
				citations(),
				numbering(),
				page_data(),
				link_check()
			]
		}),
		enhancedImages(),
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
				experimental: { async: true }
			},

			adapter: adapter(),
			paths: { origin: site.origin },
			// remoteFunctions stays off until one is written: it emits a whole extra
			// serverless function and a 54 kB server entry for zero remote functions
			experimental: { forkPreloads: true }
		})
	],
	build: {
		/*
		 * A post's media is referenced twice, by the picture and by the link to its full size, so a
		 * small diagram inlined as a data uri would ride in the html twice and never be cached.
		 * Everything else, the favicon included, keeps vite's own threshold.
		 */
		assetsInlineLimit: (file: string) => (file.includes('/posts/media/') ? false : undefined)
	},
	test: {
		expect: { requireAssertions: true },
		environment: 'node',
		include: ['src/**/*.{test,spec}.{js,ts}']
	},
	devtools: { apply: 'serve', clientAuth: true }
});
