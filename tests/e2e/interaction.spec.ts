import { expect, test, type Locator, type Page } from "@playwright/test";

const ARTICLE = "/writing/vite-8-ships-rolldown/";

/**
 * The painted surface of a control, which is the thing allowed to move. It is
 * `::before` everywhere except the phone tabs, whose `::before` marks the
 * current tab, so their surface is `::after`.
 */
async function surface(control: Locator, property: string, pseudo = "::before"): Promise<string> {
  return control.evaluate((el, [prop, part]) => getComputedStyle(el, part).getPropertyValue(prop), [
    property,
    pseudo,
  ] as const);
}

/**
 * `scale: none` and `scale: 1` both mean unscaled and both are reachable here,
 * since reduced motion neutralises the press by setting 1 rather than by
 * removing the declaration. Compare the number, not the spelling.
 */
async function surfaceScale(control: Locator, pseudo = "::before"): Promise<number> {
  const raw = await surface(control, "scale", pseudo);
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
  /* `only` names the project where the control is on screen at all. */
  const PRESSABLE = [
    { path: "/", selector: ".read-link", name: "read link", only: null, pseudo: "::before" },
    {
      path: "/",
      selector: ".searchbox",
      name: "search field",
      only: "desktop",
      pseudo: "::before",
    },
    {
      path: "/",
      selector: "a.site-nav__link",
      name: "navigation link",
      only: "desktop",
      pseudo: "::before",
    },
    { path: "/", selector: ".tabbar__tab", name: "phone tab", only: "mobile", pseudo: "::after" },
    {
      path: ARTICLE,
      selector: ".code-copy",
      name: "code copy control",
      only: null,
      pseudo: "::before",
    },
  ] as const;

  for (const control of PRESSABLE) {
    test(`${control.name} compresses its surface on press`, async ({ page }, testInfo) => {
      test.skip(control.only !== null && testInfo.project.name !== control.only, "not on screen");
      await page.goto(control.path);
      const el = page.locator(control.selector).first();
      await el.scrollIntoViewIfNeeded();

      const atRest = await surfaceScale(el, control.pseudo);
      // Polled while held: a transition only advances when the browser draws
      // a frame, and the front page's 3D cover can hold frames back in a
      // headless, software-rendered browser. A fixed wait read the start value.
      const pressed = await whilePressed(page, el, async () => {
        await expect.poll(() => surfaceScale(el, control.pseudo)).toBeLessThan(1);
        return surfaceScale(el, control.pseudo);
      });

      expect(atRest, `${control.name} should sit unscaled at rest`).toBe(1);
      expect(pressed, `${control.name} gave the pointer no press feedback`).toBeLessThan(1);
      // Compression, not collapse.
      expect(pressed).toBeGreaterThan(0.9);
    });

    test(`${control.name} does not move its own hit area when pressed`, async ({
      page,
    }, testInfo) => {
      test.skip(control.only !== null && testInfo.project.name !== control.only, "not on screen");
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
  test("an index row answers the pointer without moving its text", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "hover is a desktop input");
    await page.goto("/writing/");
    const row = page.locator(".index__link").first();
    const title = row.locator(".index__title");
    await row.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(350);

    const before = await title.boundingBox();
    const colour = () => title.evaluate((el) => getComputedStyle(el).color);
    const resting = await colour();

    await row.hover();
    // The colour eases over --duration-hover, so poll rather than reading it
    // in the same tick as the hover.
    await expect.poll(colour).not.toBe(resting);
    const after = await title.boundingBox();
    expect(after?.y, "row text must not move under the pointer").toBeCloseTo(before?.y ?? -1, 1);
    expect(after?.x).toBeCloseTo(before?.x ?? -1, 1);
  });

  test("a navigation item with no page offers no hover feedback", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "hover is a desktop input");
    await page.goto("/");
    const pending = page.locator("span.site-nav__link--pending").first();
    test.skip(
      (await page.locator("span.site-nav__link--pending").count()) === 0,
      "every section in the header has a page, so nothing renders as text",
    );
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

test.describe("code blocks", () => {
  /*
   * Code wraps rather than scrolls. A scrolled block hid the end of a line
   * behind a fade, and at 1440 the hidden part of one line was the measured
   * ratio the article is about. Checked on both projects, so at 1440 and 390.
   */
  test("a code block never hides part of a line", async ({ page }) => {
    for (const path of [ARTICLE, "/writing/contrast-as-a-build-gate/"]) {
      await page.goto(path);
      const hidden = await page
        .locator(".prose pre")
        .evaluateAll((blocks) => blocks.map((pre) => pre.scrollWidth - pre.clientWidth));
      expect(hidden.length, `${path} has code to check`).toBeGreaterThan(0);
      expect(Math.max(...hidden), `${path}: a line runs past its block`).toBeLessThanOrEqual(1);
    }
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
    await expect(page.locator(".copy-announcer")).toHaveText("Copied");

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
    const pill = page.locator(".read-link");
    await pill.scrollIntoViewIfNeeded();

    // Read rest before the press, not after it: a style read in the same tick
    // as the release still reports the state the pointer has just left.
    await page.mouse.move(2, 2);
    await page.waitForTimeout(200);
    const resting = await surface(pill, "background-color");

    const pressed = await whilePressed(page, pill, async () => {
      // Polled while held, as in the press tests above.
      await expect.poll(() => surface(pill, "background-color")).not.toBe(resting);
      return {
        scale: await surfaceScale(pill),
        background: await surface(pill, "background-color"),
      };
    });

    expect(pressed.scale, "movement should be removed").toBe(1);
    expect(pressed.background, "but the control must still answer").not.toBe(resting);
  });

  test("every header and hero control meets the 44px target", async ({ page }) => {
    await page.goto("/");
    const tooSmall: string[] = [];
    for (const selector of [
      "a.site-nav__link",
      ".searchbox",
      ".theme-switch__option",
      ".navaccount__signin",
      ".read-link",
      ".index__link",
      ".tabbar__tab",
    ]) {
      const controls = page.locator(selector);
      for (let i = 0; i < (await controls.count()); i += 1) {
        const control = controls.nth(i);
        // Each width shows its own set: the masthead links on a desktop, the
        // tab bar on a phone. A control that is not on screen has no target.
        if (!(await control.isVisible())) continue;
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
        const parent = el.closest(".index__item");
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

  test("the theme switch animates, and does so for longer than no time", async ({ page }) => {
    /*
     * The thumb's position is the only thing on the control that says which
     * theme is current, and it is the easiest motion on the site to kill by
     * accident: `:root[data-theme-switching] *` exists to stop every colour
     * transition running twice under the cross-fade, and a `*` takes the
     * thumb with it. It did, for a while, and the only symptom was that the
     * switch stopped feeling like a switch.
     *
     * The assertion is the existence of a running transition rather than a
     * count of distinct positions across sampled frames. Both are true of a
     * working thumb, but only the first is true at any frame rate: on a busy
     * two-core machine the 200ms travel can be two frames long, which makes a
     * position count report a teleport that did not happen.
     *
     * View Transitions are stubbed out on purpose. With them the travel
     * belongs to a `::view-transition-group` pseudo-element rather than to
     * the element, and the suppression rule under test is what both paths
     * have in common.
     */
    await page.addInitScript(() => {
      // biome-ignore lint/performance/noDelete: removing the capability is the point.
      delete (Document.prototype as { startViewTransition?: unknown }).startViewTransition;
    });
    await page.goto("/");
    await page.waitForTimeout(300);

    const result = await page.evaluate(async () => {
      const thumb = document.querySelector(".theme-switch__thumb");
      const dark = document.querySelector<HTMLButtonElement>(".theme-switch__option--dark");
      if (!thumb || !dark) return null;

      const start = thumb.getBoundingClientRect().x;
      dark.click();
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

      const running = thumb
        .getAnimations()
        .filter((animation): animation is CSSTransition => animation instanceof CSSTransition)
        .map((animation) => animation.transitionProperty);
      const midway = thumb.getBoundingClientRect().x;

      /*
       * The glyph's duration is read as well as its name. The first attempt
       * at exempting these from the suppression restored `animation-name`
       * and left `animation: none`'s zero duration in place, so the icon had
       * an animation, ran it in no time, and looked exactly like an icon
       * with no animation at all. A test that only asked whether one existed
       * would have passed.
       */
      const icon = document.querySelector(".theme-switch__option--dark .theme-switch__icon");
      const iconAnimations = icon?.getAnimations() ?? [];
      const iconNames = iconAnimations
        .filter((animation): animation is CSSAnimation => animation instanceof CSSAnimation)
        .map((animation) => animation.animationName);
      const iconDuration = icon ? getComputedStyle(icon).animationDuration : "0s";

      await new Promise((resolve) => setTimeout(resolve, 600));
      return {
        start,
        running,
        midway,
        iconNames,
        iconDuration,
        end: thumb.getBoundingClientRect().x,
      };
    });

    expect(result, "the switch and its thumb must both be present").not.toBeNull();
    expect(
      result?.running ?? [],
      "a transition on translate must survive the theme-switching suppression",
    ).toContain("translate");
    expect(result?.end ?? 0, "the thumb must end on the dark segment").toBeGreaterThan(
      (result?.start ?? 0) + 10,
    );
    expect(
      result?.midway ?? 0,
      "one frame in, the thumb must not already be at its destination",
    ).toBeLessThan(result?.end ?? 0);

    expect(result?.iconNames ?? [], "the glyph must turn as the thumb arrives").toContain(
      "theme-icon-arrive",
    );
    expect(
      Number.parseFloat(result?.iconDuration ?? "0"),
      "an animation suppressed to zero duration is not an animation",
    ).toBeGreaterThan(0);
  });

  test("reduced motion moves the thumb without travelling it", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForTimeout(300);

    const result = await page.evaluate(async () => {
      const thumb = document.querySelector(".theme-switch__thumb");
      const dark = document.querySelector<HTMLButtonElement>(".theme-switch__option--dark");
      if (!thumb || !dark) return null;

      const start = thumb.getBoundingClientRect().x;
      dark.click();
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      const icon = document.querySelector(".theme-switch__option--dark .theme-switch__icon");
      const running = thumb.getAnimations().length + (icon?.getAnimations().length ?? 0);
      return { start, running, after: thumb.getBoundingClientRect().x };
    });

    // A travelling object and a turning glyph are the things reduced motion
    // asks to be spared, and the control still states the theme without them.
    expect(result?.running ?? -1, "nothing may animate under reduced motion").toBe(0);
    expect(result?.after ?? 0, "the thumb must still change segment").toBeGreaterThan(
      (result?.start ?? 0) + 10,
    );
  });

  test("the theme switch states the theme and never resizes", async ({ page }) => {
    await page.goto("/");
    const light = page.getByRole("button", { name: "Light theme" });
    const dark = page.getByRole("button", { name: "Dark theme" });

    // Exactly one segment is pressed: the control says what the theme is
    // rather than what pressing it would do.
    await expect(light).toHaveAttribute("aria-pressed", /^(true|false)$/);
    const pressedAtRest = await page.locator('.theme-switch__option[aria-pressed="true"]').count();
    expect(pressedAtRest).toBe(1);

    const switchBefore = await page.locator(".theme-switch").boundingBox();
    const thumbBefore = await page.locator(".theme-switch__thumb").boundingBox();

    await dark.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.waitForTimeout(400);

    await expect(dark).toHaveAttribute("aria-pressed", "true");
    await expect(light).toHaveAttribute("aria-pressed", "false");

    const switchAfter = await page.locator(".theme-switch").boundingBox();
    const thumbAfter = await page.locator(".theme-switch__thumb").boundingBox();

    // The thumb moves; the control it sits in does not change size, so the
    // pill around it cannot be reflowed by a theme change.
    expect(thumbAfter?.x, "the thumb should travel to the other segment").toBeGreaterThan(
      (thumbBefore?.x ?? 0) + 10,
    );
    expect(switchAfter?.width).toBeCloseTo(switchBefore?.width ?? -1, 1);
    expect(switchAfter?.height).toBeCloseTo(switchBefore?.height ?? -1, 1);

    // Pressing the segment that is already current is a no-op, not a toggle.
    await dark.click();
    await page.waitForTimeout(200);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});
