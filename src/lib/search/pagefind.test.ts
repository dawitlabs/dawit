import { describe, expect, it } from 'vitest';
import { toResult, toRoute } from './pagefind.js';

describe('the route behind an indexed file', () => {
	it('drops the extension the indexer reads off disk', () => {
		expect(toRoute('/p/never-move-a-virtualenv.html')).toBe('/p/never-move-a-virtualenv');
	});

	it('leaves a route that already has none', () => {
		expect(toRoute('/about')).toBe('/about');
	});
});

describe('what a reader is shown for a result', () => {
	const data = {
		url: '/p/ses-sendrawemail.html',
		excerpt: 'the <mark>raw</mark> MIME path',
		meta: { title: 'SES will send your bulk mail', summary: 'Two different IAM actions.' },
		filters: { tag: ['email'] }
	};

	it('shows the match in context when a word was searched for', () => {
		expect(toResult(data, true)).toEqual({
			url: '/p/ses-sendrawemail',
			title: 'SES will send your bulk mail',
			tag: 'email',
			excerpt: 'the <mark>raw</mark> MIME path'
		});
	});

	it('shows the summary when nothing was searched for, not the opening words', () => {
		expect(toResult(data, false).excerpt).toBe('Two different IAM actions.');
	});

	it('falls back to the route when a page carries no title', () => {
		expect(toResult({ url: '/about.html', excerpt: '' }, true).title).toBe('/about');
	});
});
