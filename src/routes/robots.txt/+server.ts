import type { RequestHandler } from './$types';

/** A route rather than a static file, so the sitemap line carries the origin actually serving it. */
export const GET: RequestHandler = ({ url }) => {
	const body = `User-agent: *
Allow: /

Sitemap: ${url.origin}/sitemap.xml
`;

	return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
