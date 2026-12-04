import type { HandleServerError } from '@sveltejs/kit/hooks';

/**
 * Without this hook an unexpected server-side exception is recorded nowhere: `+error.svelte`
 * correctly withholds internals from the visitor, so neither side ever sees it. Only `unknown`
 * errors are logged, because `app` errors are the deliberate `error(404)` in the article route and
 * `framework` errors are mostly 404s for paths nobody published.
 *
 * The query string is never logged. It carries the attribution parameters, and a log line is not a
 * place to put them.
 */
export const handleError: HandleServerError = ({ kind, error, event }) => {
	if (kind !== 'unknown') return;

	console.error(
		JSON.stringify({
			event: 'server.error',
			route: event.route.id,
			method: event.request.method,
			path: event.url.pathname,
			requestId: event.request.headers.get('x-vercel-id'),
			message: error instanceof Error ? error.message : String(error),
			stack: error instanceof Error ? error.stack : undefined
		})
	);
};
