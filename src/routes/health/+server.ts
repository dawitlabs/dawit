import { json } from '@sveltejs/kit';
import { posts } from '#lib/posts.js';
import type { RequestHandler } from './$types';

export const prerender = false;

/** Reports what the blog actually needs to serve a page, so a green check means posts resolved. */
export const GET: RequestHandler = () =>
	json(
		{ status: posts.length > 0 ? 'ok' : 'degraded', posts: posts.length },
		{ headers: { 'cache-control': 'no-store' } }
	);
