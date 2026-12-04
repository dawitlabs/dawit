import type { Component } from 'svelte';
import type { PageLoad } from './$types';

/**
 * One article's body, fetched on its own. A universal load is not serialised, so it can hand the
 * page a component; the lazy glob keeps each article in its own chunk instead of one shared chunk
 * that every route pays for.
 */
const bodies = import.meta.glob<{ default: Component }>('/src/posts/*.svx');

export const load: PageLoad = async ({ data }) => {
	const body = bodies[`/src/posts/${data.post.slug}.svx`];
	return { ...data, Body: body ? (await body()).default : undefined };
};
