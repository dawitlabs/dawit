import { expect, test } from "@playwright/test";

const ARTICLE = "/writing/contrast-as-a-build-gate/";

test.describe("finding the way around an article", () => {
  test("every tag link resolves to a page that lists that article", async ({ page }) => {
    /*
     * These used to be plain list items styled like the rest of the mono
     * text: they read as links and did nothing. Now that they are links, a
     * tag whose page was never generated is a 404 in the one place a reader
     * was invited to click, so each one is followed rather than assumed.
     */
    await page.goto(ARTICLE);
    const title = await page.locator(".article-header__title").innerText();
    // Collected before the first navigation: visiting one tag destroys the
    // page the rest were read from.
    const hrefs = await page
      .locator(".tag")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href") ?? ""));
    expect(hrefs.length, "the fixture article must carry tags").toBeGreaterThan(0);

    for (const href of hrefs) {
      const response = await page.goto(href);
      expect(response?.status(), `${href} must exist`).toBe(200);
      await expect(
        page.locator(".article-row__title", { hasText: title }),
        `${href} must list the article it was reached from`,
      ).toBeVisible();
    }
  });

  test("only a tag worth its own search result is advertised", async ({ request }) => {
    /*
     * Two-sided on purpose. Asserting the thin page's own `noindex` meta
     * cannot fail here: the test build has no `PUBLIC_SITE_URL`, so every
     * page in it is already `noindex, nofollow` and a thin tag and a full one
     * are byte-identical in that respect. The sitemap is driven by the same
     * threshold and is observable, so that is where the rule is gated: the
     * tag with one article must be absent and the tag with two must be
     * present, which no single-sided check could tell apart from a sitemap
     * that simply lists no tags at all.
     */
    const sitemap = await (await request.get("/sitemap.xml")).text();

    expect(sitemap, "a tag holding one article adds nothing to the index").not.toContain(
      "/tags/svelte/",
    );
    expect(sitemap, "a tag holding several is a real collection").toContain("/tags/dependencies/");
  });

  test("an article offers somewhere to go next", async ({ page }) => {
    await page.goto(ARTICLE);
    const links = page.locator(".article-next__link");
    expect(await links.count(), "an article must not be a dead end").toBeGreaterThan(0);

    const href = await links.first().getAttribute("href");
    expect(href, "the continuation must point at another article").toMatch(/^\/writing\/.+/);
    expect(href).not.toBe(ARTICLE);
    expect((await page.goto(href ?? ""))?.status()).toBe(200);
  });

  test("the contents take the rail without moving the prose", async ({ page }, testInfo) => {
    /*
     * Measured against another page, not against the article at a second
     * width. The article lays out its own copy of the shell's columns so the
     * rail has somewhere to go, and the failure that copy invites is a
     * measure that quietly drifts from the one every other page uses.
     * Comparing the article to itself cannot see that: narrow the template
     * and both widths narrow together, which is exactly what a first version
     * of this test let through.
     */
    test.skip(testInfo.project.name !== "desktop", "the rail needs a desktop width");

    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto("/writing/");
    const siteColumn = await page.locator(".page-intro").boundingBox();

    await page.goto(ARTICLE);
    const withRail = await page.locator(".prose").boundingBox();
    await expect(page.locator(".toc")).toHaveCSS("position", "sticky");

    expect(
      Math.round(withRail?.width ?? 0),
      "an article must keep the measure the rest of the site is set in",
    ).toBe(Math.round(siteColumn?.width ?? -1));

    await page.setViewportSize({ width: 1000, height: 900 });
    await page.goto(ARTICLE);
    await expect(page.locator(".toc")).toHaveCSS("position", "static");
    expect(
      Math.round((await page.locator(".prose").boundingBox())?.width ?? 0),
      "and keep it when the contents drop back into the column",
    ).toBe(Math.round(withRail?.width ?? -1));
  });

  test("the contents mark the section being read", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "the rail needs a desktop width");

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(ARTICLE);

    /*
     * Compared against the rail's own last entry, not the heading's text,
     * which carries the permalink the enhancement appends to it. Scrolled to
     * the foot of the document rather than to the heading: the marker turns
     * over when a heading passes a line a third of the way down, and
     * `scrollIntoViewIfNeeded` stops as soon as the heading is visible at
     * all, which is below that line.
     */
    const last = await page.locator(".toc__link").last().innerText();
    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });

    await expect
      .poll(async () => page.locator('.toc__link[aria-current="true"]').innerText(), {
        message: "the rail must follow the reader down the article",
      })
      .toBe(last);
  });
});
