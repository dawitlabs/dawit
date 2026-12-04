import type { Post } from './post.js';

/**
 * The collection, read from disk. The glob is eager, so importing this module pulls every compiled
 * article in with it: only server loads and endpoints may import it. A component that needs one
 * article's body imports it lazily from the route instead.
 */
type PostModule = {
	metadata: { title: string; date: string; tag: string; summary: string };
	plugin_data?: { page?: { minutes?: number; words?: number } };
};

const modules = import.meta.glob<PostModule>('/src/posts/*.svx', { eager: true });

function slugFromPath(path: string): string {
	return (path.split('/').at(-1) ?? '').replace(/\.svx$/, '');
}

export const posts: Post[] = Object.entries(modules)
	.map(([path, mod]) => ({
		slug: slugFromPath(path),
		title: mod.metadata.title,
		date: mod.metadata.date,
		tag: mod.metadata.tag,
		summary: mod.metadata.summary,
		minutes: mod.plugin_data?.page?.minutes ?? 1
	}))
	.sort((a, b) => b.date.localeCompare(a.date));

export function findPost(slug: string): Post | undefined {
	return posts.find((post) => post.slug === slug);
}
