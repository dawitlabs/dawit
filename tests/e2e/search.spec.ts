import { expect, test, type Page } from "@playwright/test";

const DIALOG = "#search-dialog";

async function open(page: Page): Promise<void> {
  await page.goto("/");
  // Each width offers one trigger on screen: the masthead field or the phone tab.
  await page.locator("[data-search-trigger]").filter({ visible: true }).click();
  await expect(page.locator(DIALOG)).toHaveJSProperty("open", true);
}

test.describe("search", () => {
  test("the index serves every published article", async ({ request }) => {
    const response = await request.get("/search-index.json");
    expect(response.ok()).toBe(true);

    const documents = (await response.json()) as Array<Record<string, unknown>>;
    expect(documents.length).toBeGreaterThan(0);

    for (const doc of documents) {
      expect(typeof doc["title"]).toBe("string");
      expect(String(doc["href"])).toMatch(/^\/writing\/.+\/$/);
      // The body is what makes the search worth having; a title-only index
      // would match nothing a reader actually remembers.
      expect(String(doc["text"]).length).toBeGreaterThan(200);
      // Code fences are stripped, so a snippet is always prose.
      expect(String(doc["text"])).not.toContain("```");
    }
  });

  test("a query finds an article by its body text and opens it", async ({ page }) => {
    await open(page);
    await page.locator(".search__input").fill("rolldown");

    const results = page.locator(".search__result");
    await expect(results.first()).toBeVisible();

    // The first result is selected without the reader touching an arrow key,
    // so Enter always has a destination.
    await expect(page.locator('.search__result[aria-selected="true"]')).toHaveCount(1);
    await expect(page.locator(".search__mark").first()).toBeVisible();

    const target = await results.first().getAttribute("data-href");
    await page.keyboard.press("Enter");
    await page.waitForURL(`**${target}`);
    expect(new URL(page.url()).pathname).toBe(target);
  });

  test("the keyboard opens it, moves through it and closes it", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "there is no hardware keyboard on the phone");

    await page.goto("/");
    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.locator(DIALOG)).toHaveJSProperty("open", true);
    await expect(page.locator(".search__input")).toBeFocused();

    await page.keyboard.type("the");
    const count = await page.locator(".search__result").count();
    test.skip(count < 2, "needs at least two matches to test movement");

    const first = await page.locator(".search__result").first().getAttribute("id");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator(".search__input")).not.toHaveAttribute(
      "aria-activedescendant",
      String(first),
    );

    // Selection wraps rather than stopping dead at the end of the list.
    await page.keyboard.press("ArrowUp");
    await expect(page.locator(".search__input")).toHaveAttribute(
      "aria-activedescendant",
      String(first),
    );

    await page.keyboard.press("Escape");
    await expect(page.locator(DIALOG)).toHaveJSProperty("open", false);
  });

  test("one Escape closes it, even with a query typed", async ({ page }) => {
    await open(page);
    await page.locator(".search__input").fill("rolldown");

    // Chrome gives `input[type="search"]` its own Escape handling that clears
    // the field and never reaches the dialog. Without the explicit handler the
    // first press empties the box and leaves the palette open, which is the
    // opposite of what pressing Escape means.
    await page.keyboard.press("Escape");
    await expect(page.locator(DIALOG)).toHaveJSProperty("open", false);
  });

  test("a query that matches nothing says so", async ({ page }) => {
    await open(page);
    await page.locator(".search__input").fill("xylophone quarterly");
    await expect(page.locator(".search__results")).toBeEmpty();
    await expect(page.locator(".search__status")).toBeVisible();
    await expect(page.locator(".search__status")).toHaveText(/no articles match/i);
  });

  test("the result count is announced", async ({ page }) => {
    await open(page);
    await page.locator(".search__input").fill("rolldown");
    const announcer = page.locator(".search__announcer");
    await expect(announcer).toHaveAttribute("aria-live", "polite");
    await expect(announcer).toHaveText(/\d+ results?|1 result/);
  });

  test("clicking the backdrop closes it, clicking the panel does not", async ({ page }) => {
    await open(page);

    await page.locator(".search__panel").click({ position: { x: 10, y: 10 } });
    await expect(page.locator(DIALOG)).toHaveJSProperty("open", true);

    // Below the panel is backdrop, which is not a node: the dialog itself
    // reports as the target there.
    await page.locator(DIALOG).click({ position: { x: 20, y: 700 } });
    await expect(page.locator(DIALOG)).toHaveJSProperty("open", false);
  });

  test("the palette's own controls meet the target size", async ({ page }) => {
    /*
     * The trigger was checked; the dialog it opens was not, and its close
     * button measured 40x32. On the phone that button is the only way out of
     * the palette besides guessing that the backdrop is tappable.
     */
    await open(page);
    /*
     * The panel opens from scale 0.97, so a box measured mid-transition is
     * the target multiplied by whatever the scale had reached: 43.947 for a
     * button that is 44. Waiting for the animation rather than for a guessed
     * duration measures the control at rest.
     */
    await page
      .locator(".search__panel")
      .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));

    const close = page.locator(".search__close");
    await expect(close).toHaveAttribute("aria-label", /close/i);
    const box = await close.boundingBox();
    expect(box?.width ?? 0, "the close button must be a full target").toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0, "the close button must be a full target").toBeGreaterThanOrEqual(44);

    await page.locator(".search__input").fill("the");
    await expect(page.locator(".search__result").first()).toBeVisible();
    for (const result of await page.locator(".search__result").all()) {
      const row = await result.boundingBox();
      expect(row?.height ?? 0, "a result row must be tappable").toBeGreaterThanOrEqual(44);
    }
  });

  test("the keyboard hints are shown to keyboards and hidden from touch", async ({ page }) => {
    // Printing Esc on a device with no Esc key is noise, not guidance.
    await open(page);
    const hints = page.locator(".search__hints");
    const coarse = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
    await expect(hints).toHaveCSS("display", coarse ? "none" : "flex");
  });

  test("a list with more below says so at its edge", async ({ page }, testInfo) => {
    // Same minification trap as the reading rule: the fade is a scroll-driven
    // animation, and a folded `animation` shorthand kills it silently.
    test.skip(testInfo.project.name !== "mobile", "one run of this is enough");

    /*
     * Deliberately short. The list is capped at the screen now, so at the
     * project's 844px it holds every article in the fixture and never
     * overflows; a real phone gives the page about 660px once the browser
     * chrome is subtracted. The fade is only meaningful when there is more
     * below, so the viewport is set to produce that rather than hoping for it.
     */
    await page.setViewportSize({ width: 390, height: 600 });
    await open(page);
    const list = page.locator(".search__results");
    await expect(list.locator(".search__result").first()).toBeVisible();

    const state = await list.evaluate((el) => ({
      scrollable: el.scrollHeight > el.clientHeight,
      animations: el.getAnimations().length,
      fade: getComputedStyle(el).getPropertyValue("--search-overflow-fade"),
    }));

    expect(state.scrollable, "the fixture must overflow for this to mean anything").toBe(true);
    expect(state.animations, "the fade must be attached to the list's scroll").toBeGreaterThan(0);
    expect(
      Number.parseFloat(state.fade),
      "and must be showing at the top, where there is more below",
    ).toBeGreaterThan(0);
  });

  test("the trigger meets the target size and names itself", async ({ page }) => {
    await page.goto("/");
    const trigger = page.locator("[data-search-trigger]").filter({ visible: true });
    await expect(trigger).toHaveAccessibleName(/search/i);
    const box = await trigger.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(40);
    expect(box?.height).toBeGreaterThanOrEqual(40);
  });
});
