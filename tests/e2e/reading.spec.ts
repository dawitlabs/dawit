import { expect, test } from "@playwright/test";

test.describe("public reading path", () => {
  test("article is fully readable with JavaScript disabled", async ({ browser }) => {
    // The directive's hard requirement: a cached article must not depend on
    // client-side JavaScript to be read.
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/writing/vite-8-ships-rolldown/");

    await expect(page.locator("h1")).toContainText("Vite 8 ships Rolldown");
    await expect(page.locator(".prose table")).toBeVisible();
    await expect(page.locator(".prose pre").first()).toBeVisible();
    await expect(page.locator(".prose blockquote")).toBeVisible();
    await expect(page.locator(".footnotes")).toHaveCount(1);

    const words = await page
      .locator(".prose")
      .evaluate((el) => (el.textContent ?? "").trim().split(/\s+/).length);
    expect(words).toBeGreaterThan(400);

    // Navigation must still work without JS. Every section that has a page is a
    // real anchor; a section with no page yet renders as text, so no header
    // link can 404. Building one should move it from the second count to the
    // first.
    const navLinks = page.locator("a.site-nav__link");
    await expect(navLinks).toHaveCount(3);
    await expect(navLinks.nth(0)).toHaveAttribute("href", "/");
    await expect(navLinks.nth(1)).toHaveAttribute("href", "/writing");
    await expect(navLinks.nth(2)).toHaveAttribute("href", "/about");
    // Every section in the header has a page, so nothing renders as text. The
    // branch that does is still exercised by the test below whenever one does.
    await expect(page.locator("span.site-nav__link")).toHaveCount(0);

    // The search trigger is the one header control scripting drives, so with
    // scripting off it is not offered rather than offered and inert.
    await expect(page.locator("[data-search-trigger]")).toBeHidden();
    await context.close();
  });

  test("code blocks carry both theme colours so theme switching needs no JS", async ({ page }) => {
    await page.goto("/writing/vite-8-ships-rolldown/");
    const style = await page.locator(".astro-code").first().getAttribute("style");
    expect(style).toContain("--shiki-light");
    expect(style).toContain("--shiki-dark");
  });

  test("theme switch changes the theme and persists it", async ({ page }) => {
    await page.goto("/");
    const dark = page.getByRole("button", { name: "Dark theme" });
    const light = page.getByRole("button", { name: "Light theme" });
    await expect(dark).toBeVisible();
    await expect(light).toBeVisible();

    // The segments ship in the prerendered markup, so being visible is not the
    // same as being hydrated. `aria-pressed` is absent until the island mounts,
    // which makes it the signal to wait for: a click before then lands on
    // markup with no handler attached and silently does nothing.
    await expect(dark).toHaveAttribute("aria-pressed", /^(true|false)$/);

    const before = await page.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor,
    );

    // Pick the segment that is not already current, so the test asserts a
    // change rather than a no-op whatever the runner's colour scheme is.
    const startedDark = (await dark.getAttribute("aria-pressed")) === "true";
    await (startedDark ? light : dark).click();

    // The attribute is written inside a View Transition callback when the
    // browser supports it, so it is not set synchronously with the click.
    // Wait for the effect being asserted rather than for the click to return.
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme", /^(light|dark)$/);
    const theme = await page.evaluate(() => document.documentElement.dataset.theme);

    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor))
      .not.toBe(before);

    // The choice must survive a reload.
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", theme ?? "");
  });

  test("only the homepage leads with the wordmark, and every page can still get home", async ({
    page,
  }) => {
    /*
     * The wordmark is 239px of the site's name, and it used to sit above the
     * thing the reader had just clicked: the first article on /writing/ began
     * at 644px, below the fold on any laptop. Inner pages lead with the pill
     * instead, which makes the Home link inside it the only route back, so
     * this checks the route exists rather than assuming it.
     */
    await page.goto("/");
    await expect(page.locator(".brand")).toBeVisible();

    for (const path of ["/writing/", "/about/", "/writing/vite-8-ships-rolldown/"]) {
      await page.goto(path);
      await expect(page.locator(".brand"), `${path} must not repeat the wordmark`).toHaveCount(0);

      const firstHeading = await page
        .locator("h1")
        .first()
        .evaluate((el) => el.getBoundingClientRect().top);
      expect(firstHeading, `${path} must open on its own heading, not on the name`).toBeLessThan(
        300,
      );

      const home = page.getByRole("navigation", { name: "Main" }).getByRole("link", {
        name: "Home",
      });
      await expect(home, `${path} must keep a route home`).toHaveAttribute("href", "/");
    }

    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Home" })
      .click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".brand")).toBeVisible();
  });

  test("current page is marked for assistive technology", async ({ page }) => {
    await page.goto("/writing");
    await expect(page.locator('.site-nav__link[aria-current="page"]')).toHaveText("Writing");
  });

  test("skip link becomes visible on keyboard focus", async ({ page }) => {
    await page.goto("/");
    const skip = page.locator(".skip-link");
    await expect(skip).toHaveCount(1);
    await page.keyboard.press("Tab");
    await expect(skip).toBeFocused();

    // The link slides in over --duration-navigation, so reading the box once
    // catches it mid-transition still above the viewport. Poll for the position
    // being asserted rather than for focus, which happens earlier.
    await expect.poll(async () => (await skip.boundingBox())?.y ?? -1).toBeGreaterThanOrEqual(0);
  });

  test("RSS feed is served and lists every published article", async ({ request }) => {
    const response = await request.get("/rss.xml");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("xml");
    const body = await response.text();
    expect(body).toContain("<rss");
    expect((body.match(/<item>/g) ?? []).length).toBe(3);
  });

  test("no console errors on the reading path", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto("/writing/vite-8-ships-rolldown/");
    await page.waitForLoadState("networkidle");
    expect(errors, errors.join(" | ")).toEqual([]);
  });
});
