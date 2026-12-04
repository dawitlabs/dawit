import { expect, test } from '@playwright/test';

const TERMINAL = '/p/never-move-a-virtualenv';
const ANNOTATED = '/p/ses-sendrawemail';

test.describe('a code block in an article', () => {
	test('carries its title, its caption and the language it was written in', async ({ page }) => {
		await page.goto(TERMINAL);
		const block = page.locator('.code-block[data-language="bash"]');
		await expect(block.locator('.code-block-title')).toHaveText('deploy.sh');
		await expect(block.locator('.code-block-caption')).toContainText('built where it will run');
		await expect(block.locator('pre')).toHaveClass(/language-bash/);
	});

	test('the code styles ship in a stylesheet the page links, not in the post chunk', async ({
		page,
		request
	}) => {
		await page.goto(TERMINAL);
		const hrefs = await page
			.locator('link[rel="stylesheet"]')
			.evaluateAll((links) => links.map((l) => (l as HTMLLinkElement).href));
		const linked = (
			await Promise.all(hrefs.map(async (href) => (await request.get(href)).text()))
		).join('\n');
		expect(linked).toContain('.code-block-title');
		expect(linked).toContain('.tok.keyword');
		expect(linked).toContain('.code-block-copy');
	});

	test('an annotated line says so with a glyph, not with its colour alone', async ({ page }) => {
		await page.goto(ANNOTATED);
		const line = page.locator('.twinkleplop .l.error');
		await expect(line).toHaveCount(1);
		const glyph = await line.evaluate((node) => getComputedStyle(node, '::before').content);
		expect(glyph).toContain('!');
	});
});

test.describe('without javascript', () => {
	test.use({ javaScriptEnabled: false });

	test('the code is already highlighted, because the highlighter ran at build time', async ({
		page
	}) => {
		await page.goto(ANNOTATED);
		await expect(page.locator('.tok.keyword').first()).toBeVisible();
		await expect(page.locator('.tok.comment').first()).toContainText('authorises against');
	});

	test('no copy button is offered, because it could not copy', async ({ page }) => {
		await page.goto(TERMINAL);
		await expect(page.locator('.code-block-copy').first()).toBeHidden();
	});
});

test.describe('the copy button', () => {
	test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

	test('copies the code, shows that it did, and goes back to offering it', async ({ page }) => {
		await page.goto(TERMINAL);
		const block = page.locator('.code-block[data-language="shellsession"]');
		const button = block.locator('.code-block-copy');
		await expect(button).toHaveAttribute('data-state', '');
		await expect(button).toHaveAccessibleName('Copy code');

		await button.click();
		await expect(button).toHaveAttribute('data-state', 'copied');
		await expect(block.locator('.code-block-status')).toHaveText('Copied');
		const copied = await page.evaluate(() => navigator.clipboard.readText());
		expect(copied).toContain('systemctl status app');
		// the prompt is part of the session the reader sees, and the copy is what they see
		expect(copied).toContain('$ ');

		await expect(button).toHaveAttribute('data-state', '', { timeout: 4000 });
	});

	test('says so when the page has no clipboard to write to', async ({ page }) => {
		await page.goto(TERMINAL);
		await page.evaluate(() => {
			Object.defineProperty(navigator, 'clipboard', {
				value: { writeText: () => Promise.reject(new Error('denied')) }
			});
		});
		const block = page.locator('.code-block[data-language="shellsession"]');
		await block.locator('.code-block-copy').click();
		await expect(block.locator('.code-block-copy')).toHaveAttribute('data-state', 'failed');
		await expect(block.locator('.code-block-status')).toBeVisible();
		await expect(block.locator('.code-block-status')).toHaveText('Copy failed');
	});
});
