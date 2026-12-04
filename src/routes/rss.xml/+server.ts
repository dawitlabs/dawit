import { posts } from '#lib/posts.js';
import { site } from '#lib/site.js';
import type { RequestHandler } from './$types';

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

export const prerender = true;

export const GET: RequestHandler = () => {
	const origin = site.origin;
	const items = posts
		.map(
			(post) => `		<item>
			<title>${escapeXml(post.title)}</title>
			<link>${origin}/p/${post.slug}</link>
			<guid isPermaLink="true">${origin}/p/${post.slug}</guid>
			<description>${escapeXml(post.summary)}</description>
			<pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate>
		</item>`
		)
		.join('\n');

	const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
	<channel>
		<title>${escapeXml(site.title)}</title>
		<link>${origin}</link>
		<description>${escapeXml(site.description)}</description>
		<language>en</language>
		<atom:link href="${origin}/rss.xml" rel="self" type="application/rss+xml" />
${items}
	</channel>
</rss>
`;

	return new Response(body, {
		headers: { 'content-type': 'application/xml; charset=utf-8' }
	});
};
