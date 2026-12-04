import { getTextDirection } from '#lib/paraglide/runtime.js';
import { paraglideMiddleware } from '#lib/paraglide/server.js';
import type { Handle } from '@sveltejs/kit/hooks';

/**
 * Better Auth was in this chain and ran `auth.api.getSession()` on every request, which needs a
 * database. DATABASE_URL is still the scaffold placeholder, so every route answered 500.
 * Restore it from docs/gotchas.md once a real DATABASE_URL exists.
 */
export const handle: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) =>
		resolve(
			{ ...event, request },
			{
				transformPageChunk: ({ html }) =>
					html
						.replace('%paraglide.lang%', locale)
						.replace('%paraglide.dir%', getTextDirection(locale))
			}
		)
	);
