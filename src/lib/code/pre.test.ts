import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Pre from './Pre.svelte';

const code = 'const answer = 42;\n';

describe('the pre a code fence renders through', () => {
	it('carries the fence title, caption and language', () => {
		const { body } = render(Pre, {
			props: { code, lang: 'ts', title: 'app.ts', caption: 'A caption.' }
		});
		expect(body).toContain('data-language="ts"');
		expect(body).toContain('>app.ts<');
		expect(body).toContain('>A caption.<');
	});

	it('names what the button copies, so it is not one of many "Copy"', () => {
		const { body } = render(Pre, { props: { code, title: 'deploy.sh' } });
		expect(body).toContain('aria-label="Copy code of deploy.sh"');
	});

	it('starts idle, with a live region already in the page for its result', () => {
		const { body } = render(Pre, { props: { code } });
		expect(body).toContain('data-state=""');
		expect(body).toContain('role="status"');
	});

	it('leaves the button out of a fence marked nocopy', () => {
		const { body } = render(Pre, { props: { code, nocopy: true } });
		expect(body).not.toContain('code-block-copy');
	});

	it('leaves the button out when there is no code to copy', () => {
		const { body } = render(Pre, { props: { lang: 'ts' } });
		expect(body).not.toContain('code-block-copy');
	});

	it('hides the icon from the accessible name the button already has', () => {
		const { body } = render(Pre, { props: { code } });
		expect(body).toContain('aria-hidden="true"');
	});
});
