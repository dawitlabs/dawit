import { describe, expect, it } from 'vitest';
import {
	buildTrackedUrl,
	CATEGORIES,
	PARAM_NAMES,
	PARAMS,
	parseTrackingParams,
	stripTrackingParams,
	TRACKING_PARAM_NAMES
} from './url-params.js';

const BASE = 'https://example.com/p/ses-sendrawemail';

describe('registry', () => {
	it('declares 55 parameters across 8 categories', () => {
		expect(PARAM_NAMES).toHaveLength(55);
		expect(CATEGORIES).toHaveLength(8);
		expect(new Set(PARAM_NAMES.map((name) => PARAMS[name].category))).toEqual(new Set(CATEGORIES));
	});

	it('counts match the eight documented groups', () => {
		const counts = Object.fromEntries(
			CATEGORIES.map((category) => [
				category,
				PARAM_NAMES.filter((name) => PARAMS[name].category === category).length
			])
		);
		expect(counts).toEqual({
			campaign: 10,
			advertising: 10,
			referral: 7,
			content: 7,
			newsletter: 5,
			experiment: 5,
			navigation: 6,
			presentation: 5
		});
	});
});

describe('parseTrackingParams', () => {
	it('reads known parameters and ignores everything else', () => {
		const url = new URL(`${BASE}?utm_source=google&session_token=secret&nonsense=1`);
		expect(parseTrackingParams(url)).toEqual({ utm_source: 'google' });
	});

	it('lowercases sources but leaves click identifiers untouched', () => {
		const url = new URL(`${BASE}?utm_source=Google&gclid=AbCdEf123`);
		expect(parseTrackingParams(url)).toEqual({ utm_source: 'google', gclid: 'AbCdEf123' });
	});

	it('drops values that are empty, oversized, malformed or carry control characters', () => {
		const url = new URL(`${BASE}?utm_source=&position=third&content_position=2`);
		url.searchParams.set('utm_id', 'x'.repeat(129));
		url.searchParams.set('ref', 'a\u0000b');
		expect(parseTrackingParams(url)).toEqual({ content_position: '2' });
	});
});

describe('buildTrackedUrl', () => {
	it('attaches only the parameters given, never the whole registry', () => {
		const built = new URL(
			buildTrackedUrl(BASE, { utm_source: 'Google', utm_medium: 'cpc', variant: 'b' })
		);
		expect([...built.searchParams.keys()].sort()).toEqual(['utm_medium', 'utm_source', 'variant']);
		expect(built.searchParams.get('utm_source')).toBe('google');
	});

	it('rejects a value the parser would later drop', () => {
		expect(() => buildTrackedUrl(BASE, { utm_source: 'has space' })).toThrow(/utm_source/);
	});

	it('round-trips through the parser', () => {
		const params = { utm_campaign: 'engineering_launch', gclid: 'AbC123', content_id: 'art_001' };
		expect(parseTrackingParams(new URL(buildTrackedUrl(BASE, params)))).toEqual(params);
	});
});

describe('stripTrackingParams', () => {
	it('removes tracking parameters and keeps presentation ones', () => {
		const url = new URL(`${BASE}?utm_source=google&gclid=AbC&theme=dark&highlight=intro`);
		const cleaned = stripTrackingParams(url);
		expect([...cleaned.searchParams.keys()].sort()).toEqual(['highlight', 'theme']);
	});

	it('leaves a clean URL identical, so nothing is written back', () => {
		const url = new URL(`${BASE}?theme=dark`);
		expect(stripTrackingParams(url).href).toBe(url.href);
	});

	it('leaves parameters the registry does not own alone', () => {
		const url = new URL(`${BASE}?utm_source=google&page=2`);
		expect([...stripTrackingParams(url).searchParams.keys()]).toEqual(['page']);
	});

	it('treats the 50 non-presentation parameters as attribution', () => {
		expect(TRACKING_PARAM_NAMES).toHaveLength(50);
		expect(TRACKING_PARAM_NAMES).not.toContain('theme');
	});
});
