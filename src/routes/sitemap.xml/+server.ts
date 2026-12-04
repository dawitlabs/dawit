import { posts } from '#lib/posts.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	const entries = [
		{ loc: url.origin, lastmod: posts[0]?.date },
		{ loc: `${url.origin}/about`, lastmod: undefined },
		...posts.map((post) => ({ loc: `${url.origin}/p/${post.slug}`, lastmod: post.date }))
	];

	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
	.map(
		({ loc, lastmod }) =>
			`\t<url>\n\t\t<loc>${loc}</loc>${lastmod ? `\n\t\t<lastmod>${lastmod}</lastmod>` : ''}\n\t</url>`
	)
	.join('\n')}
</urlset>
`;

	return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
