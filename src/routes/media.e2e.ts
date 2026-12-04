import { expect, test } from '@playwright/test';

const FIGURE = '/p/never-move-a-virtualenv';
const COMPARE = '/p/ses-sendrawemail';

test.describe('a figure in an article', () => {
	test('renders the image with its caption, and waits to download it', async ({ page }) => {
		await page.goto(FIGURE);
		const figure = page.locator('article figure.figure').first();
		await expect(figure.locator('img')).toBeVisible();
		await expect(figure.locator('figcaption')).toContainText('The interpreter path is written');
		await expect(figure.locator('img')).toHaveAttribute('loading', 'lazy');
	});

	test('the image is a link to its own full size, so a pointer is not the only way in', async ({
		page
	}) => {
		await page.goto(FIGURE);
		const link = page.locator('article figure.figure a[data-media-zoom]').first();
		const href = await link.getAttribute('href');
		expect(href).toMatch(/\.svg$/);
		await expect(link).toHaveAccessibleName(/shebang/);
	});

	test('the media styles ship in a stylesheet the page links, not in the post chunk', async ({
		page,
		request
	}) => {
		await page.goto(FIGURE);
		const hrefs = await page
			.locator('link[rel="stylesheet"]')
			.evaluateAll((links) => links.map((l) => (l as HTMLLinkElement).href));
		expect(hrefs.length).toBeGreaterThan(0);

		const sheets = await Promise.all(hrefs.map(async (href) => (await request.get(href)).text()));
		// a post's body is imported lazily, so a stylesheet that travels with it reaches nobody
		// who has javascript off: these classes have to be in a sheet the document links
		const linked = sheets.join('\n');
		expect(linked).toContain('.figure-caption');
		expect(linked).toContain('.media-zoom');
		expect(linked).toContain('.embed');
	});
});

test.describe('the lightbox is not downloaded until a reader opens an image', () => {
	test('no script carries it on arrival, and one does after the click', async ({ page }) => {
		const scripts: Promise<string>[] = [];
		page.on('response', (response) => {
			if (response.url().endsWith('.js') && response.status() === 200) {
				scripts.push(response.text());
			}
		});
		await page.goto(FIGURE, { waitUntil: 'networkidle' });
		const onArrival = await Promise.all(scripts);
		expect(onArrival.filter((text) => text.includes('pswp'))).toEqual([]);

		await page.locator('article figure.figure a[data-media-zoom]').first().click();
		const dialog = page.locator('.pswp');
		await expect(dialog).toBeVisible();

		const afterClick = await Promise.all(scripts);
		expect(afterClick.filter((text) => text.includes('pswp')).length).toBeGreaterThan(0);
		// the reader stays on the article: the image opens over it rather than replacing it
		expect(new URL(page.url()).pathname).toBe(FIGURE);
	});

	test('focus moves into the dialog, and escape closes it again', async ({ page }) => {
		await page.goto(FIGURE);
		await page.locator('article figure.figure a[data-media-zoom]').first().click();
		const dialog = page.locator('.pswp');
		await expect(dialog).toBeVisible();

		// photoswipe traps focus and binds the keyboard when its opening animation ends, so a test
		// that presses escape before then has its keypress dropped
		await expect
			.poll(() => page.evaluate(() => document.activeElement?.classList.contains('pswp')))
			.toBe(true);

		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
		// focus returns to the image that opened it, rather than to the top of the document
		await expect(page.locator('a[data-media-zoom]').first()).toBeFocused();
	});
});

test.describe('the comparison slider', () => {
	test('becomes one slider with javascript', async ({ page }) => {
		await page.goto(COMPARE);
		const slider = page.locator('img-comparison-slider');
		await expect(slider).toHaveClass(/rendered/);
		await expect(slider.locator('img[slot="first"]')).toBeAttached();
		await expect(slider.locator('img[slot="second"]')).toBeAttached();
	});

	test.describe('without javascript', () => {
		test.use({ javaScriptEnabled: false });

		test('both states stay on the page as plain images', async ({ page }) => {
			await page.goto(COMPARE);
			const slider = page.locator('img-comparison-slider');
			await expect(slider).not.toHaveClass(/rendered/);
			await expect(slider.locator('img')).toHaveCount(2);
			await expect(slider.locator('img').first()).toBeVisible();
			await expect(slider.locator('img').last()).toBeVisible();
		});
	});
});

test.describe('an article reads with its figures and no javascript', () => {
	test.use({ javaScriptEnabled: false });

	test('the figure, its image and its caption are all there', async ({ page }) => {
		await page.goto(FIGURE);
		const figure = page.locator('article figure.figure').first();
		await expect(figure.locator('img')).toBeVisible();
		await expect(figure.locator('figcaption')).toContainText('The interpreter path is written');
	});
});
