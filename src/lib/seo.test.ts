import { describe, expect, it } from 'vitest';
import { escapeXml, jsonLd } from './seo.js';

/** The headline an attacker would need, if a post title ever came from anywhere but the repo. */
const BREAKOUT = '</script><script>alert(1)</script>';

describe('jsonLd', () => {
	it('cannot close the script tag that carries it', () => {
		const payload = jsonLd({ headline: BREAKOUT });

		expect(payload).not.toContain('</script>');
		expect(payload).not.toContain('<script>');
		expect(payload).toContain('\\u003c');
	});

	it('escapes every < in the payload, not just the first', () => {
		expect(jsonLd({ a: '<', b: '<', c: '<<' })).not.toMatch(/[^\\u]</);
	});

	it('still produces JSON that parses back to the original value', () => {
		expect(JSON.parse(jsonLd({ headline: BREAKOUT }))).toEqual({ headline: BREAKOUT });
	});

	it('leaves a quote and a backslash to JSON.stringify', () => {
		expect(JSON.parse(jsonLd({ headline: 'a "quoted" c:\\path' }))).toEqual({
			headline: 'a "quoted" c:\\path'
		});
	});
});

describe('escapeXml', () => {
	it('escapes the four characters that would break a feed', () => {
		expect(escapeXml('a & b < c > d " e')).toBe('a &amp; b &lt; c &gt; d &quot; e');
	});

	it('escapes an ampersand once, not twice', () => {
		expect(escapeXml('<')).toBe('&lt;');
		expect(escapeXml('<')).not.toBe('&amp;lt;');
	});

	it('cannot inject an element into a title', () => {
		expect(escapeXml('</title><script>alert(1)</script>')).not.toContain('<');
	});

	it('leaves ordinary prose alone', () => {
		expect(escapeXml('SES will send your bulk mail')).toBe('SES will send your bulk mail');
	});
});
