import { expect, test } from '@playwright/test';

/** A word that appears inside one article and in no title, summary or listing. */
const BODY_WORD = 'shebang';

test.describe('a reader can search the writing', () => {
	test('nothing of the search is downloaded until a reader opens it', async ({ page }) => {
		const requested: string[] = [];
		page.on('request', (request) => requested.push(request.url()));
		await page.goto('/', { waitUntil: 'networkidle' });

		const scriptsAtRest = requested.filter((url) => url.endsWith('.js')).length;
		expect(requested.filter((url) => url.includes('pagefind'))).toEqual([]);

		await page.locator('.search-trigger').click();
		await expect(page.locator('.search-result').first()).toBeVisible();

		expect(requested.filter((url) => url.includes('pagefind')).length).toBeGreaterThan(0);
		expect(requested.filter((url) => url.endsWith('.js')).length).toBeGreaterThan(scriptsAtRest);
	});

	test('before a word is typed it offers the writing, newest first', async ({ page }) => {
		await page.goto('/');
		const newest = await page.locator('section h3 a').first().innerText();

		await page.keyboard.press('ControlOrMeta+k');
		await expect(page.locator('.search-panel')).toBeVisible();

		const results = page.locator('.search-result');
		await expect(results).toHaveCount(4);
		await expect(results.first().locator('.search-result-title')).toHaveText(newest);

		// the summary, not the opening words of the page, which would repeat the title
		const excerpt = await results.first().locator('.search-result-excerpt').innerText();
		expect(excerpt).not.toContain(newest);
		expect(excerpt.length).toBeGreaterThan(40);
	});

	test('a word from inside an article finds it and marks the match', async ({ page }) => {
		await page.goto('/');
		await page.keyboard.press('ControlOrMeta+k');
		await page.locator('.search-input').fill(BODY_WORD);

		const results = page.locator('.search-result');
		await expect(results).toHaveCount(1);
		await expect(results.first().locator('mark').first()).toHaveText(BODY_WORD);
		await expect(results.first().locator('.search-result-tag')).toHaveText('deploys');
	});

	test('a word in nothing published says so, and says what was searched for', async ({ page }) => {
		await page.goto('/');
		await page.keyboard.press('ControlOrMeta+k');
		await page.locator('.search-input').fill('kubernetes');

		await expect(page.locator('.search-result')).toHaveCount(0);
		await expect(page.locator('.search-note')).toContainText('kubernetes');
	});

	test('the keyboard alone reaches the article', async ({ page }) => {
		await page.goto('/');
		await page.keyboard.press('ControlOrMeta+k');
		await page.locator('.search-input').fill(BODY_WORD);
		await expect(page.locator('.search-result')).toHaveCount(1);

		await page.keyboard.press('ArrowDown');
		await expect(page.locator('.search-result[data-selected]')).toHaveCount(1);
		await page.keyboard.press('Enter');

		await expect(page).toHaveURL(/\/p\/never-move-a-virtualenv$/);
		await expect(page.locator('article h1')).toBeVisible();
	});

	test('escape closes it and the page is left as it was', async ({ page }) => {
		await page.goto('/');
		await page.keyboard.press('ControlOrMeta+k');
		await expect(page.locator('.search-panel')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.locator('.search-panel')).toHaveCount(0);
		await expect(page).toHaveURL(/\/$/);
	});
});

test.describe('without javascript', () => {
	test.use({ javaScriptEnabled: false });

	test('the field is not offered, and the writing is still listed', async ({ page }) => {
		await page.goto('/');
		// the button is prerendered like everything else; the stylesheet is what withholds it
		await expect(page.locator('.search-trigger')).toBeHidden();
		await expect(page.locator('section h3 a')).toHaveCount(4);
	});
});
