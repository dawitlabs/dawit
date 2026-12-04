import { site } from '#lib/site.js';
import type { RequestHandler } from './$types';

export const prerender = true;

/** A route rather than a static file so the sitemap line stays in step with site.origin. */
export const GET: RequestHandler = () => {
	const body = `User-agent: *
Allow: /

Sitemap: ${site.origin}/sitemap.xml
`;

	return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
