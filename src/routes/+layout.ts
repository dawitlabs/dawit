/**
 * Everything the blog serves is markdown committed to the repository, so every route can be built
 * once and served as a file. `/health` opts out, because a health check that answers from a cache
 * reports the cache's health. Unknown paths still reach a function, which renders `+error.svelte`.
 */
export const prerender = true;
