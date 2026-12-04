import type { RequestEvent } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleError } from './hooks.server.js';

/**
 * A RequestEvent carries a dozen members the hook never reads, and building them all would test
 * the fixture rather than the hook. Only the three it touches are real.
 */
function requestEvent(href: string): RequestEvent {
	return {
		url: new URL(href),
		route: { id: '/p/[slug]' },
		request: new Request(href, { headers: { 'x-vercel-id': 'cdg1::iad1::abc123' } })
	} as unknown as RequestEvent;
}

/** Structural, so the test does not have to name vitest's generic spy type. */
type Spy = { mock: { calls: unknown[][] } };

function silenceConsoleError() {
	return vi.spyOn(console, 'error').mockImplementation(() => {});
}

function firstLine(spy: Spy): string {
	return String(spy.mock.calls[0]?.[0]);
}

function logged(spy: Spy): Record<string, unknown> {
	return JSON.parse(firstLine(spy)) as Record<string, unknown>;
}

const ARTICLE = 'https://dawit.dev/p/ses-sendrawemail';

describe('handleError', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('logs an unexpected exception with the route and the platform request id', async () => {
		const spy = silenceConsoleError();

		await handleError({ kind: 'unknown', error: new Error('boom'), event: requestEvent(ARTICLE) });

		expect(spy).toHaveBeenCalledOnce();
		expect(logged(spy)).toMatchObject({
			event: 'server.error',
			route: '/p/[slug]',
			method: 'GET',
			path: '/p/ses-sendrawemail',
			requestId: 'cdg1::iad1::abc123',
			message: 'boom'
		});
	});

	it('never writes the query string, which carries the attribution parameters', async () => {
		const spy = silenceConsoleError();

		await handleError({
			kind: 'unknown',
			error: new Error('boom'),
			event: requestEvent(`${ARTICLE}?utm_source=newsletter&gclid=SECRET_CLICK_ID`)
		});

		expect(firstLine(spy)).not.toContain('utm_source');
		expect(firstLine(spy)).not.toContain('SECRET_CLICK_ID');
		expect(logged(spy).path).toBe('/p/ses-sendrawemail');
	});

	it('stays quiet for a deliberate error() and for a framework 404', async () => {
		const spy = silenceConsoleError();

		await handleError({
			kind: 'app',
			error: { status: 404, message: 'No post with that name' },
			event: requestEvent(ARTICLE)
		});
		await handleError({
			kind: 'framework',
			error: { status: 404, message: 'Not Found' },
			event: requestEvent(ARTICLE)
		});

		expect(spy).not.toHaveBeenCalled();
	});

	it('describes a thrown non-Error rather than logging undefined', async () => {
		const spy = silenceConsoleError();

		await handleError({ kind: 'unknown', error: 'a bare string', event: requestEvent(ARTICLE) });

		// JSON.stringify drops an undefined value, so the key is absent rather than null
		expect(logged(spy)).toMatchObject({ message: 'a bare string' });
		expect(logged(spy)).not.toHaveProperty('stack');
	});

	it('returns nothing, so the default 500 and its safe message stand', async () => {
		silenceConsoleError();

		const result = await handleError({
			kind: 'unknown',
			error: new Error('internal detail'),
			event: requestEvent(ARTICLE)
		});

		expect(result).toBeUndefined();
	});
});
