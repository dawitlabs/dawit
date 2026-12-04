import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';

const AXE_PATH = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

const ROUTES = ['/', '/about', '/p/never-move-a-virtualenv', '/p/ses-sendrawemail'];
const WIDTHS = [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920];
const TOKENS = ['paper', 'ink', 'ink-muted', 'ink-faint', 'rule', 'surface', 'focus', 'selection'];

type TextRole = {
	selector: string;
	sample: string;
	px: number;
	foreground: string;
	background: string;
	ratio: number;
	required: number;
};

type AxeViolation = { id: string; impact: string | null; help: string; nodes: number };

type AxeWindow = Window & {
	axe: {
		run: (
			context: unknown,
			options: unknown
		) => Promise<{
			violations: Array<{ id: string; impact: string | null; help: string; nodes: unknown[] }>;
		}>;
	};
};

/**
 * Reads every rendered text role and its composited contrast ratio.
 *
 * The colours come off a canvas rather than out of `getComputedStyle`, because Chrome returns a
 * computed colour in the space it was authored in: an `oklch()` value parsed as if it were RGB
 * reports near-black for every role and a ratio of 1:1 for the whole page. Painting the stack of
 * backgrounds and then the text colour uses the browser's own colour engine and composites alpha
 * the way the compositor does, so it stays correct for any colour syntax added later.
 */
async function readTextRoles(page: Page): Promise<TextRole[]> {
	return page.evaluate(() => {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 1;
		const context = canvas.getContext('2d', { willReadFrequently: true });
		if (!context) throw new Error('no 2d context');

		const paint = (layers: string[]): [number, number, number] => {
			context.clearRect(0, 0, 1, 1);
			for (const layer of layers) {
				context.fillStyle = layer;
				context.fillRect(0, 0, 1, 1);
			}
			const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
			return [r, g, b];
		};
		const isOpaque = (colour: string): boolean => {
			context.clearRect(0, 0, 1, 1);
			context.fillStyle = colour;
			context.fillRect(0, 0, 1, 1);
			return context.getImageData(0, 0, 1, 1).data[3] === 255;
		};
		const toHex = ([r, g, b]: [number, number, number]): string =>
			'#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
		const luminance = ([r, g, b]: [number, number, number]): number => {
			const channel = (value: number): number => {
				const v = value / 255;
				return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
			};
			return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
		};
		const contrast = (fg: [number, number, number], bg: [number, number, number]): number => {
			const [light, dark] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
			return (light + 0.05) / (dark + 0.05);
		};

		const backgroundStack = (element: Element): string[] => {
			const layers: string[] = [];
			for (let node: Element | null = element; node; node = node.parentElement) {
				const background = getComputedStyle(node).backgroundColor;
				if (background === 'rgba(0, 0, 0, 0)' || background === 'transparent') continue;
				layers.unshift(background);
				if (isOpaque(background)) break;
			}
			if (layers.length === 0 || !isOpaque(layers[0])) layers.unshift('white');
			return layers;
		};

		const describe = (element: Element): string => {
			const classes = [...element.classList].slice(0, 2).join('.');
			return element.tagName.toLowerCase() + (classes ? '.' + classes : '');
		};

		const roles = new Map<string, ReturnType<typeof measure>>();
		const measure = (element: Element) => {
			const style = getComputedStyle(element);
			const layers = backgroundStack(element);
			const background = paint(layers);
			const foreground = paint([...layers, style.color]);
			const px = parseFloat(style.fontSize);
			const isLarge = px >= 24 || (px >= 18.66 && parseInt(style.fontWeight, 10) >= 700);
			return {
				selector: describe(element),
				sample: (element.textContent ?? '').trim().slice(0, 32),
				px,
				foreground: toHex(foreground),
				background: toHex(background),
				ratio: Math.round(contrast(foreground, background) * 100) / 100,
				required: isLarge ? 3 : 4.5
			};
		};

		for (const element of document.querySelectorAll('body *')) {
			if (element.tagName === 'SCRIPT' || element.tagName === 'STYLE') continue;
			const hasOwnText = [...element.childNodes].some(
				(node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
			);
			if (!hasOwnText) continue;
			const style = getComputedStyle(element);
			if (style.visibility === 'hidden' || style.display === 'none' || style.opacity === '0')
				continue;
			const role = measure(element);
			const key = [role.px, role.foreground, role.background].join('|');
			if (!roles.has(key)) roles.set(key, role);
		}
		return [...roles.values()];
	});
}

async function runAxe(page: Page): Promise<AxeViolation[]> {
	await page.addScriptTag({ path: AXE_PATH });
	return page.evaluate(async () => {
		const { axe } = window as unknown as AxeWindow;
		const result = await axe.run(document, {
			runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
		});
		return result.violations.map((violation) => ({
			id: violation.id,
			impact: violation.impact,
			help: violation.help,
			nodes: violation.nodes.length
		}));
	});
}

for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`${colorScheme} theme`, () => {
		test.use({ colorScheme });

		for (const route of ROUTES) {
			test(`every text role on ${route} meets WCAG AA`, async ({ page }) => {
				await page.goto(route);
				await page.evaluate(() => document.fonts.ready);
				const roles = await readTextRoles(page);
				expect(roles.length).toBeGreaterThan(3);
				const failing = roles.filter((role) => role.ratio < role.required);
				expect(failing, JSON.stringify(failing, null, 2)).toEqual([]);
			});
		}

		test('every colour token resolves', async ({ page }) => {
			await page.goto('/');
			const unresolved = await page.evaluate((names: string[]) => {
				const root = getComputedStyle(document.documentElement);
				return names.filter((name) => root.getPropertyValue(`--color-${name}`).trim() === '');
			}, TOKENS);
			expect(unresolved).toEqual([]);
		});

		test('the focus ring clears 3:1 against the page it sits on', async ({ page }) => {
			await page.goto('/');
			const ratio = await page.evaluate(() => {
				const canvas = document.createElement('canvas');
				canvas.width = canvas.height = 1;
				const context = canvas.getContext('2d', { willReadFrequently: true });
				if (!context) throw new Error('no 2d context');
				const paint = (colour: string): [number, number, number] => {
					context.clearRect(0, 0, 1, 1);
					context.fillStyle = colour;
					context.fillRect(0, 0, 1, 1);
					const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
					return [r, g, b];
				};
				const luminance = ([r, g, b]: [number, number, number]): number => {
					const channel = (value: number): number => {
						const v = value / 255;
						return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
					};
					return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
				};
				const root = getComputedStyle(document.documentElement);
				const focus = luminance(paint(root.getPropertyValue('--color-focus').trim()));
				const paper = luminance(paint(root.getPropertyValue('--color-paper').trim()));
				const [light, dark] = [focus, paper].sort((a, b) => b - a);
				return (light + 0.05) / (dark + 0.05);
			});
			expect(ratio).toBeGreaterThanOrEqual(3);
		});

		test('no route scrolls sideways at any supported width', async ({ page }) => {
			for (const width of WIDTHS) {
				for (const route of ROUTES) {
					// a fresh load per width: a resized page keeps whatever layout it computed at load
					await page.setViewportSize({ width, height: 900 });
					await page.goto(route);
					const overflow = await page.evaluate(() => ({
						scrollWidth: document.documentElement.scrollWidth,
						innerWidth: window.innerWidth
					}));
					expect(
						overflow.scrollWidth,
						`${route} at ${width}px scrolls to ${overflow.scrollWidth}`
					).toBeLessThanOrEqual(overflow.innerWidth);
				}
			}
		});

		test('axe reports no WCAG 2.2 AA violation on any route', async ({ page }) => {
			for (const route of ROUTES) {
				await page.goto(route);
				const violations = await runAxe(page);
				expect(violations, `${route}: ${JSON.stringify(violations)}`).toEqual([]);
			}
		});

		test('every text role in the search dialog meets WCAG AA', async ({ page }) => {
			await page.goto('/');
			await page.evaluate(() => document.fonts.ready);
			await page.locator('.search-trigger').click();
			await page.locator('.search-input').fill('shebang');
			await expect(page.locator('.search-result mark').first()).toBeVisible();

			const roles = await readTextRoles(page);
			const failing = roles.filter((role) => role.ratio < role.required);
			expect(failing, JSON.stringify(failing, null, 2)).toEqual([]);
		});

		test('axe reports no violation with the search dialog open', async ({ page }) => {
			await page.goto('/');
			await page.locator('.search-trigger').click();
			await expect(page.locator('.search-result').first()).toBeVisible();

			const violations = await runAxe(page);
			expect(violations, JSON.stringify(violations)).toEqual([]);
		});
	});
}

test.describe('structure and controls', () => {
	test('the layout owns exactly one main, one nav and the first-focusable skip link', async ({
		page
	}) => {
		for (const route of ROUTES) {
			await page.goto(route);
			await expect(page.locator('main')).toHaveCount(1);
			await expect(page.locator('main')).toHaveAttribute('id', 'content');
			await expect(page.locator('nav')).toHaveCount(1);

			await page.keyboard.press('Tab');
			const skip = page.locator('.skip-link');
			await expect(skip).toBeFocused();
			const box = await skip.boundingBox();
			expect(box, 'the skip link has no box when focused').not.toBeNull();
			// WCAG 2.2 2.5.8: 24 by 24 CSS pixels for a standalone target
			expect(box!.width).toBeGreaterThanOrEqual(24);
			expect(box!.height).toBeGreaterThanOrEqual(24);
			expect(box!.y).toBeGreaterThanOrEqual(0);
		}
	});

	test('code sets in a monospaced face, measured by glyph advance', async ({ page }) => {
		await page.goto('/p/never-move-a-virtualenv');
		const probe = await page.evaluate(() => {
			const sample = document.querySelector('.reading pre');
			if (!sample) throw new Error('no code block on the page this asserts about');
			const span = document.createElement('span');
			span.style.cssText = `position:absolute;visibility:hidden;font:16px ${getComputedStyle(sample).fontFamily}`;
			document.body.append(span);
			span.textContent = 'iiiiiiiiii';
			const narrow = span.getBoundingClientRect().width;
			span.textContent = 'MMMMMMMMMM';
			const wide = span.getBoundingClientRect().width;
			span.remove();
			return { narrow, wide, fontSize: getComputedStyle(sample).fontSize };
		});
		expect(Math.abs(probe.narrow - probe.wide)).toBeLessThan(0.5);
		expect(parseFloat(probe.fontSize)).toBeGreaterThanOrEqual(14);
	});

	test('the publication carries one radius, on controls only', async ({ page }) => {
		await page.goto('/p/never-move-a-virtualenv');
		const radii = await page.evaluate(() =>
			[
				...new Set(
					[...document.querySelectorAll('body *')]
						.map((element) => getComputedStyle(element).borderRadius)
						.filter((radius) => radius !== '0px')
				)
			].sort()
		);
		expect(radii).toEqual(['2px']);
	});
});

test.describe('reduced motion', () => {
	test.use({ reducedMotion: 'reduce' });

	test('transitions are suppressed', async ({ page }) => {
		await page.goto('/p/never-move-a-virtualenv');
		const duration = await page.evaluate(() => {
			const button = document.querySelector('.code-block-copy');
			return button ? getComputedStyle(button).transitionDuration : null;
		});
		// serialised as "1e-05s", so assert the number rather than the string
		expect(duration).not.toBeNull();
		expect(parseFloat(duration!)).toBeLessThan(0.01);
	});
});
