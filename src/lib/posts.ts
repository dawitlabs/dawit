import type { Component } from 'svelte';

type PostModule = {
	default: Component;
	metadata: { title: string; date: string; tag: string; summary: string };
	plugin_data?: { page?: { minutes?: number; words?: number } };
};

const modules = import.meta.glob<PostModule>('/src/posts/*.svx', { eager: true });

export type Post = {
	slug: string;
	title: string;
	date: string;
	tag: string;
	summary: string;
	minutes: number;
};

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

export function postComponent(slug: string): Component | undefined {
	return Object.entries(modules).find(([path]) => slugFromPath(path) === slug)?.[1].default;
}

/** Dates are plain YYYY-MM-DD, read as UTC so the day never shifts by timezone. */
export function formatPostDate(date: string): string {
	return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
}
