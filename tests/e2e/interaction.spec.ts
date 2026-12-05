import { expect, test, type Locator, type Page } from "@playwright/test";

const ARTICLE = "/writing/vite-8-ships-rolldown/";

/** The painted surface of a control, which is the thing allowed to move. */
async function surface(control: Locator, property: string): Promise<string> {
  return control.evaluate(
    (el, prop) => getComputedStyle(el, "::before").getPropertyValue(prop),
    property,
  );
}

/**
 * `scale: none` and `scale: 1` both mean unscaled and both are reachable here,
 * since reduced motion neutralises the press by setting 1 rather than by
 * removing the declaration. Compare the number, not the spelling.
 */
async function surfaceScale(control: Locator): Promise<number> {
  const raw = await surface(control, "scale");
  if (raw === "none" || raw === "") return 1;
  return Number(raw.split(" ")[0]);
}

/**
 * Holds the pointer down on a control, reads something, and releases away from
 * it so the click is cancelled rather than completed. Most of these controls
 * are links, and a real click would navigate mid-assertion.
 */
async function whilePressed<T>(page: Page, control: Locator, read: () => Promise<T>): Promise<T> {
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  if (!box) throw new Error("control has no box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  try {
    // Longer than --duration-press (80ms), so the press has fully landed.
    await page.waitForTimeout(160);
    return await read();
  } finally {
    await page.mouse.move(2, 2);
    await page.mouse.up();
  }
}

test.describe("press feedback", () => {
  const PRESSABLE = [
    { path: "/", selector: ".pill--solid", name: "hero primary pill" },
    { path: "/", selector: ".pill--outline", name: "hero secondary pill" },
    { path: "/", selector: ".icon-button", name: "theme toggle" },
    { path: "/", selector: "a.site-nav__link", name: "navigation link" },
    { path: ARTICLE, selector: ".code-copy", name: "code copy control" },
  ] as const;

  for (const control of PRESSABLE) {
    test(`${control.name} compresses its surface on press`, async ({ page }) => {
      await page.goto(control.path);
      const el = page.locator(control.selector).first();
      await el.scrollIntoViewIfNeeded();

      const atRest = await surfaceScale(el);
      const pressed = await whilePressed(page, el, () => surfaceScale(el));

      expect(atRest, `${control.name} should sit unscaled at rest`).toBe(1);
      expect(pressed, `${control.name} gave the pointer no press feedback`).toBeLessThan(1);
      // Compression, not collapse.
      expect(pressed).toBeGreaterThan(0.9);
    });

    test(`${control.name} does not move its own hit area when pressed`, async ({ page }) => {
      await page.goto(control.path);
      const el = page.locator(control.selector).first();
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(100);

      const before = await el.boundingBox();
      const during = await whilePressed(page, el, () => el.boundingBox());

      expect(before).not.toBeNull();
      expect(during).not.toBeNull();
      // The painted surface compresses; the target the pointer is holding must
      // not, or the pointer can slide out from under it mid-press.
      expect(during?.width).toBeCloseTo(before?.width ?? -1, 1);
      expect(during?.height).toBeCloseTo(before?.height ?? -1, 1);
      expect(during?.x).toBeCloseTo(before?.x ?? -1, 1);
      expect(during?.y).toBeCloseTo(before?.y ?? -1, 1);
    });
  }
});

test.describe("hover", () => {
  test("a card lifts its elevation without moving its own text", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "hover is a desktop input");
    await page.goto("/");
    const card = page.locator(".latest__column .entry").first();
    const title = card.locator(".entry__title");
    await card.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(350);

    const titleBefore = await title.boundingBox();
    const shadowBefore = await surface(card, "opacity");

    await card.locator("a").first().hover();
    // The elevation crossfades over --duration-interaction, so poll for the
    // value being asserted rather than reading it in the same tick.
    await expect.poll(() => surface(card, "opacity")).toBe("1");
    const titleAfter = await title.boundingBox();

    expect(shadowBefore, "card should rest flat").toBe("0");
    expect(titleAfter?.y, "card text must not move under the pointer").toBeCloseTo(
      titleBefore?.y ?? -1,
      1,
    );
    expect(titleAfter?.x).toBeCloseTo(titleBefore?.x ?? -1, 1);
  });

  test("a navigation item with no page offers no hover feedback", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "hover is a desktop input");
    await page.goto("/");
    const pending = page.locator("span.site-nav__link--pending").first();
    const read = () =>
      pending.evaluate((el) => {
        const own = getComputedStyle(el);
        const before = getComputedStyle(el, "::before");
        return `${own.backgroundColor}|${own.color}|${before.backgroundColor}|${own.cursor}`;
      });

    const atRest = await read();
    await pending.hover();
    await page.waitForTimeout(300);

    expect(await read(), "a span that is not a link must not light up").toBe(atRest);
    expect(atRest).toContain("|auto");
  });

  test("inline article links answer the pointer", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "hover is a desktop input");
    await page.goto(ARTICLE);
    const link = page.locator(".prose p a:not([data-footnote-ref])").first();
    await link.scrollIntoViewIfNeeded();
    const colour = () => link.evaluate((el) => getComputedStyle(el).textDecorationColor);

    const atRest = await colour();
    await link.hover();
    // Regression guard: `a:hover` lives in @layer base and the prose link rule
    // in @layer components, so the base rule could never reach inside an
    // article and these two values were identical.
    await expect.poll(colour).not.toBe(atRest);
  });
});

test.describe("scroll affordances", () => {
  test("a code block fades the edge it can still scroll towards", async ({ page }) => {
    // Narrow enough that the sample really overflows at every project width.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(ARTICLE);

    const pre = page.locator(".code-block pre").first();
    await pre.scrollIntoViewIfNeeded();
    const range = await pre.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(range, "the sample must overflow for this to mean anything").toBeGreaterThan(0);

    const edges = async () =>
      page.evaluate(() => {
        const start = document.querySelector(".code-block__edge--start");
        const end = document.querySelector(".code-block__edge--end");
        if (!start || !end) return null;
        return {
          start: Number(getComputedStyle(start).opacity),
          end: Number(getComputedStyle(end).opacity),
        };
      });

    // Unscrolled: nothing behind, more ahead.
    expect(await edges()).toEqual({ start: 0, end: 1 });

    await pre.evaluate((el) => {
      el.scrollLeft = el.scrollWidth - el.clientWidth;
    });
    // These are scroll-driven animations rather than transitions, so this
    // asserts the declaration survived the CSS build: Lightning CSS folds
    // `animation-timeline` into the `animation` shorthand, which no browser
    // accepts, and the whole effect disappears with no error anywhere.
    await expect.poll(edges).toEqual({ start: 1, end: 0 });
  });
});

test.describe("code copy", () => {
  test("copies the block, and never claims success before it has", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(ARTICLE);

    const frame = page.locator(".code-block").first();
    const button = frame.locator(".code-copy");
    await frame.scrollIntoViewIfNeeded();

    const expected = ((await frame.locator("pre").textContent()) ?? "").trim();
    expect(expected.length).toBeGreaterThan(10);

    await expect(button).toHaveAttribute("data-state", "idle");
    await expect(button).toHaveAttribute("aria-label", "Copy code");

    await button.click();
    await expect(button).toHaveAttribute("data-state", "copied");
    await expect(button).toHaveAttribute("aria-label", "Copied");

    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard.trim()).toBe(expected);

    // The confirmation is announced, not merely drawn.
    await expect(page.locator("[role='status']")).toHaveText("Copied");

    // And it returns to offering the action rather than staying confirmed.
    await expect(button).toHaveAttribute("data-state", "idle", { timeout: 4000 });
  });

  test("rapid repeated clicks do not stack up", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(ARTICLE);
    const button = page.locator(".code-copy").first();
    await button.scrollIntoViewIfNeeded();

    await button.click();
    await button.click();
    await button.click();

    await expect(button).toHaveAttribute("data-state", "copied");
    // One control, one state: three clicks must not leave three timers racing
    // to reset it, nor leave it stuck mid-confirmation.
    await expect(button).toHaveAttribute("data-state", "idle", { timeout: 4000 });
    await expect(page.locator(".code-copy[data-state='copied']")).toHaveCount(0);
  });

  test("the control keeps one size through every state", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(ARTICLE);
    const button = page.locator(".code-copy").first();
    await button.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);

    const idle = await button.boundingBox();
    await button.click();
    await expect(button).toHaveAttribute("data-state", "copied");
    const copied = await button.boundingBox();

    expect(copied?.width).toBeCloseTo(idle?.width ?? -1, 1);
    expect(copied?.height).toBeCloseTo(idle?.height ?? -1, 1);
  });
});

test.describe("input modalities", () => {
  test("reduced motion keeps the feedback and drops the movement", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const pill = page.locator(".pill--solid");
    await pill.scrollIntoViewIfNeeded();

    // Read rest before the press, not after it: a style read in the same tick
    // as the release still reports the state the pointer has just left.
    await page.mouse.move(2, 2);
    await page.waitForTimeout(200);
    const resting = await surface(pill, "background-color");

    const pressed = await whilePressed(page, pill, async () => ({
      scale: await surfaceScale(pill),
      background: await surface(pill, "background-color"),
    }));

    expect(pressed.scale, "movement should be removed").toBe(1);
    expect(pressed.background, "but the control must still answer").not.toBe(resting);
  });

  test("every header and hero control meets the 44px target", async ({ page }) => {
    await page.goto("/");
    const tooSmall: string[] = [];
    for (const selector of [
      ".brand",
      "a.site-nav__link",
      ".icon-button",
      ".pill",
      ".latest__all",
    ]) {
      const controls = page.locator(selector);
      for (let i = 0; i < (await controls.count()); i += 1) {
        const control = controls.nth(i);
        // The icon button paints at 36px and carries its target on a
        // pseudo-element, so the target is measured, not the paint.
        const target = await control.evaluate((el) => {
          const own = el.getBoundingClientRect();
          const after = getComputedStyle(el, "::after");
          const width = after.content === "none" ? own.width : Number.parseFloat(after.width);
          const height = after.content === "none" ? own.height : Number.parseFloat(after.height);
          return {
            width: Number.isNaN(width) ? own.width : Math.max(own.width, width),
            height: Number.isNaN(height) ? own.height : Math.max(own.height, height),
          };
        });
        if (target.height < 44) {
          tooSmall.push(`${selector}[${i}] -> ${target.width}x${target.height}`);
        }
      }
    }
    expect(tooSmall, tooSmall.join("; ")).toEqual([]);
  });

  test("keyboard focus is visible on every control it reaches", async ({ page }) => {
    await page.goto("/");
    const unmarked: string[] = [];

    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      const report = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const own = getComputedStyle(el);
        const ring = own.outlineStyle !== "none" && Number.parseFloat(own.outlineWidth) > 0;
        // A row or card may carry the ring on the reader's behalf.
        const parent = el.closest(".article-row, .entry");
        const parentRing =
          parent !== null &&
          getComputedStyle(parent).outlineStyle !== "none" &&
          Number.parseFloat(getComputedStyle(parent).outlineWidth) > 0;
        return {
          label: `${el.tagName.toLowerCase()}.${(el.className || "").toString().split(" ")[0]}`,
          visible: el.matches(":focus-visible"),
          ring: ring || parentRing,
        };
      });
      if (report === null) continue;
      if (report.visible && !report.ring) unmarked.push(report.label);
    }

    expect(unmarked, `focused with no visible indicator: ${unmarked.join(", ")}`).toEqual([]);
  });

  test("the theme control swaps its icon without changing size", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: /toggle colour theme/i });
    await expect(toggle).toHaveAttribute("aria-pressed", /^(true|false)$/);

    const before = await toggle.boundingBox();
    const iconsBefore = await page.locator(".theme-toggle__icon").count();

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", /^(light|dark)$/);
    await page.waitForTimeout(400);

    const after = await toggle.boundingBox();
    // Both glyphs stay in the layout and cross-fade, so neither the control
    // nor the header beside it can be resized by a theme change.
    expect(await page.locator(".theme-toggle__icon").count()).toBe(iconsBefore);
    expect(after?.width).toBeCloseTo(before?.width ?? -1, 1);
    expect(after?.height).toBeCloseTo(before?.height ?? -1, 1);
  });
});
