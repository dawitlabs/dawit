import { expect, test, type Page } from '@playwright/test';

/** A phrase from deep inside one article that never appears on any listing page. */
const BODY_PHRASE = 'shebang';
const ARTICLE = '/p/never-move-a-virtualenv';

async function scriptBodies(page: Page, path: string): Promise<{ url: string; text: string }[]> {
	const pending: Promise<{ url: string; text: string }>[] = [];
	page.on('response', (response) => {
		const url = response.url();
		if (url.endsWith('.js') && response.status() === 200) {
			pending.push(response.text().then((text) => ({ url, text })));
		}
	});
	await page.goto(path, { waitUntil: 'networkidle' });
	return Promise.all(pending);
}

test.describe('article bodies stay out of the pages that do not show them', () => {
	test('the index downloads no article body', async ({ page }) => {
		const scripts = await scriptBodies(page, '/');
		expect(scripts.length).toBeGreaterThan(0);
		const carrying = scripts.filter((s) => s.text.includes(BODY_PHRASE)).map((s) => s.url);
		expect(carrying).toEqual([]);
	});

	test('an article downloads its own body and no other', async ({ page }) => {
		const scripts = await scriptBodies(page, ARTICLE);
		const carrying = scripts.filter((s) => s.text.includes(BODY_PHRASE));
		expect(carrying).toHaveLength(1);

		// a phrase unique to a different article must not ride along
		const other = scripts.filter((s) => s.text.includes('86,400'));
		expect(other).toEqual([]);
	});

	test('client-side navigation renders the body it fetched', async ({ page }) => {
		await page.goto('/');
		await page.locator('section h3 a').first().click();
		await expect(page.locator('article .reading h2').first()).toBeVisible();
		const chars = await page.locator('.reading').innerText();
		expect(chars.length).toBeGreaterThan(200);
	});
});

test.describe('a link reads as a link before anyone hovers it', () => {
	test('every link outside the masthead carries a rule at rest', async ({ page }) => {
		await page.goto('/');
		const bare = await page.evaluate(() =>
			[...document.querySelectorAll('a')]
				.filter((a) => !a.closest('header') && !a.classList.contains('skip-link'))
				.filter((a) => getComputedStyle(a).textDecorationLine !== 'underline')
				.map((a) => a.textContent?.trim().slice(0, 40))
		);
		expect(bare).toEqual([]);
	});

	test('the footer link is distinguishable from the plain text beside it', async ({ page }) => {
		await page.goto('/');
		const pair = await page.evaluate(() => {
			const read = (el: Element) => {
				const s = getComputedStyle(el);
				return { color: s.color, line: s.textDecorationLine };
			};
			return {
				link: read(document.querySelector('footer nav a')!),
				plain: read(document.querySelector('footer span')!)
			};
		});
		// same colour by design, so the rule is the whole cue and has to be there
		expect(pair.link.color).toBe(pair.plain.color);
		expect(pair.link.line).toBe('underline');
		expect(pair.plain.line).toBe('none');
	});
});

test.describe('headings are permalinks without reading as decoration', () => {
	test('a fragment lands the heading clear of the viewport edge', async ({ page }) => {
		await page.goto(ARTICLE);
		const id = await page.locator('.reading h2').first().getAttribute('id');
		await page.goto(`${ARTICLE}#${id}`);
		const top = await page
			.locator(`#${id}`)
			.evaluate((el) => Math.round(el.getBoundingClientRect().top));
		expect(top).toBeGreaterThanOrEqual(16);
	});

	test('the anchor mark stays out of the accessible name', async ({ page }) => {
		await page.goto(ARTICLE);
		const link = page.locator('.reading h2 a').first();
		const name = await link.evaluate((el) => el.textContent?.trim() ?? '');
		await expect(link).toHaveAccessibleName(name);
		expect(await link.getAttribute('href')).toMatch(/^#/);
	});

	test('the mark appears on keyboard focus and reserves its space', async ({ page }) => {
		await page.goto(ARTICLE);
		const link = page.locator('.reading h2 a').first();
		const before = await link.boundingBox();
		await link.focus();
		await expect
			.poll(() => link.evaluate((el) => getComputedStyle(el, '::after').opacity))
			.toBe('1');
		expect((await link.boundingBox())?.width).toBe(before?.width);
	});
});

test.describe('the copy control tells the truth', () => {
	test('a refused clipboard reports failure, not success', async ({ page }) => {
		await page.addInitScript(() => {
			Object.defineProperty(navigator, 'clipboard', {
				configurable: true,
				value: { writeText: () => Promise.reject(new Error('refused')) }
			});
		});
		await page.goto(ARTICLE);
		// an article carries more than one fence, so each assertion names the block it is about
		const block = page.locator('.code-block').first();
		await block.locator('.code-block-copy').click();
		await expect(block.locator('.code-block-status')).toHaveText('Copy failed');
	});

	test('the confirmation does not move the code or the button', async ({ page }) => {
		await page.goto(ARTICLE);
		const block = page.locator('.code-block').first();
		const button = block.locator('.code-block-copy');
		const code = block.locator('.code-block-body pre');
		// clicking scrolls, and boundingBox is viewport relative: settle the scroll before measuring
		await button.scrollIntoViewIfNeeded();
		const before = { button: await button.boundingBox(), code: await code.boundingBox() };
		await button.click();
		await expect(block.locator('.code-block-status')).not.toHaveText('');
		expect(await button.boundingBox()).toEqual(before.button);
		expect(await code.boundingBox()).toEqual(before.code);
	});
});

test.describe('navigation feedback waits for a navigation worth reporting', () => {
	test('a slow navigation shows the indicator', async ({ page }) => {
		await page.goto('/');
		await page.route('**/_app/immutable/**', async (route) => {
			await new Promise((r) => setTimeout(r, 900));
			await route.continue();
		});
		await page.locator('footer nav a').first().click();
		const bar = page.locator('.nav-progress');
		await expect(bar).toBeAttached();
		// the delay is what keeps it off a navigation the site can serve instantly
		expect(await bar.evaluate((el) => getComputedStyle(el).animationDelay)).toBe('0.2s');
	});
});

test.describe('the publication reads without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('an article renders its body, headings and code', async ({ page }) => {
		await page.goto(ARTICLE);
		await expect(page.locator('h1')).toBeVisible();
		await expect(page.locator('.reading h2')).toHaveCount(3);
		await expect(page.locator('.code-block-body').first()).toBeVisible();
		expect((await page.locator('.reading').innerText()).length).toBeGreaterThan(500);
	});

	test('the index lists every post and links to them', async ({ page }) => {
		await page.goto('/');
		const links = page.locator('section h3 a');
		await expect(links).toHaveCount(4);
		expect(await links.first().getAttribute('href')).toMatch(/\/p\/[a-z-]+$/);
	});
});
