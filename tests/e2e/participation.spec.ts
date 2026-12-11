import { expect, test } from "@playwright/test";

import {
  type Account,
  clearComments,
  closeDatabase,
  countComments,
  countReactions,
  removeAccount,
  signUp,
} from "./participation";

const ARTICLE = "contrast-as-a-build-gate";
const PATH = `/writing/${ARTICLE}/`;

/*
 * Three accounts for the whole file, not one per test.
 *
 * Better Auth rate limits its own sign-up route, so a suite that registers a
 * fresh reader for every case refuses itself partway through with 429. These
 * are made once, and their comments are cleared between tests so the posting
 * limit stays out of the tests that are not about it.
 */
let confirmed: Account;
let stranger: Account;
let unconfirmed: Account;

test.beforeAll(async ({ playwright, baseURL }) => {
  /*
   * Room for the sign-up backoff. Better Auth refuses the later registrations
   * in a run with 429, and the harness waits rather than failing, which can
   * take longer than the thirty seconds a hook gets by default.
   */
  test.setTimeout(120_000);

  /*
   * The Origin header is set explicitly. Better Auth refuses a request that
   * carries none with "Missing or null Origin", which is its CSRF check doing
   * its job: a standalone request context sends no Origin, and a sign-up that
   * could be made without one could be made from any page on the internet.
   */
  const request = await playwright.request.newContext(
    baseURL ? { baseURL, extraHTTPHeaders: { origin: baseURL } } : {},
  );
  confirmed = await signUp(request, "confirmed", { verified: true });
  stranger = await signUp(request, "stranger", { verified: true });
  unconfirmed = await signUp(request, "unconfirmed", { verified: false });
  await request.dispose();
});

test.beforeEach(async () => {
  await clearComments(confirmed.email);
  await clearComments(stranger.email);
});

test.afterAll(async () => {
  for (const account of [confirmed, stranger, unconfirmed]) {
    if (account) await removeAccount(account.email);
  }
  await closeDatabase();
});

test.describe("who may do what", () => {
  test("a reader with no account can read everything and write nothing", async ({
    page,
    request,
  }) => {
    /*
     * The premise of the whole feature in one test. The UI half is a
     * courtesy and the API half is the boundary, so both are asserted:
     * passing only the first would describe a site where the comment box is
     * merely hidden from someone who could still post by other means.
     */
    await page.goto(PATH);
    await page.locator(".participation").scrollIntoViewIfNeeded();

    await expect(page.locator(".participation__heading")).toBeVisible();
    await expect(page.locator(".reactions__button").first()).toBeVisible();
    await expect(page.locator(".signin"), "sign-in options wait until asked").toHaveCount(0);
    await expect(page.locator(".comments__signin")).toBeVisible();
    await expect(page.locator(".comment-form"), "no box for someone who cannot post").toHaveCount(
      0,
    );
    await expect(
      page.getByRole("button", { name: /^(Edit|Delete)$/ }),
      "nothing of anyone's to change",
    ).toHaveCount(0);

    const before = await countComments(ARTICLE);

    for (const [route, body] of [
      ["/api/comments", { articleSlug: ARTICLE, body: "from nobody" }],
      ["/api/reactions", { articleSlug: ARTICLE, kind: "like", active: true }],
    ] as const) {
      const response = await request.post(route, { data: body });
      expect(response.status(), `${route} must refuse an anonymous write`).toBe(401);
      expect(((await response.json()) as { reason: string }).reason).toBe("anonymous");
    }

    expect(await countComments(ARTICLE), "and must write nothing").toBe(before);
  });

  test("pressing a reaction while signed out explains, and writes nothing", async ({ page }) => {
    await page.goto(PATH);
    await page.locator(".participation").scrollIntoViewIfNeeded();
    await expect(page.locator(".reactions__button").first()).toBeVisible();

    const before = await countReactions(ARTICLE);
    await page.locator(".reactions__button").first().click();

    await expect(page.locator(".signin--prompted")).toBeVisible();
    await expect(
      page.locator(".signin"),
      "the reason is given focus, not just shown",
    ).toBeFocused();
    expect(await countReactions(ARTICLE), "a refused press is not a write").toBe(before);
  });

  test("an unconfirmed address is told why, and still cannot post", async ({ request }) => {
    const response = await request.post("/api/comments", {
      headers: { cookie: unconfirmed.cookie },
      data: { articleSlug: ARTICLE, body: "before confirming" },
    });

    expect(response.status()).toBe(403);
    const payload = (await response.json()) as { reason: string; error: string };
    expect(payload.reason).toBe("unverified");
    expect(payload.error, "the message has to say what to do next").toMatch(/confirm/i);
  });

  test("a confirmed reader can post, and only on an article that exists", async ({ request }) => {
    const posted = await request.post("/api/comments", {
      headers: { cookie: confirmed.cookie },
      data: { articleSlug: ARTICLE, body: "A comment from the suite." },
    });
    expect(posted.status()).toBe(201);

    /*
     * `article_slug` carries no foreign key, because an article is a file and
     * not a row, so this check is the only thing between the table and rows
     * keyed on any string at all.
     */
    const invented = await request.post("/api/comments", {
      headers: { cookie: confirmed.cookie },
      data: { articleSlug: "an-article-nobody-wrote", body: "nowhere" },
    });
    expect(invented.status()).toBe(404);
    expect(((await invented.json()) as { reason: string }).reason).toBe("unknown-article");
  });

  test("one reader cannot delete another reader's comment", async ({ request }) => {
    const created = await request.post("/api/comments", {
      headers: { cookie: confirmed.cookie },
      data: { articleSlug: ARTICLE, body: "Mine, not yours." },
    });
    const { comment } = (await created.json()) as { comment: { id: string } };

    const theft = await request.delete("/api/comments", {
      headers: { cookie: stranger.cookie },
      data: { id: comment.id },
    });
    /*
     * 404 rather than 403. "You may not delete this" would confirm that the
     * id names a real comment, which is a thing a stranger should not be able
     * to learn by asking.
     */
    expect(theft.status()).toBe(404);

    const after = await request.get(`/api/comments?article=${ARTICLE}`, {
      headers: { cookie: confirmed.cookie },
    });
    const ids = ((await after.json()) as { comments: Array<{ id: string }> }).comments.map(
      (row) => row.id,
    );
    expect(ids, "the comment must survive the attempt").toContain(comment.id);

    const own = await request.delete("/api/comments", {
      headers: { cookie: confirmed.cookie },
      data: { id: comment.id },
    });
    expect(own.status(), "but its author may remove it").toBe(200);
  });

  test("a comment cannot bring markup with it", async ({ request, page, baseURL }) => {
    const hostile = [
      "<script>window.__owned = true</script>",
      '<img src=x onerror="window.__owned = true">',
      '<a href="javascript:void(0)">tap</a>',
      "`safe code`",
    ].join("\n\n");

    const created = await request.post("/api/comments", {
      headers: { cookie: confirmed.cookie },
      data: { articleSlug: ARTICLE, body: hostile },
    });
    expect(created.status()).toBe(201);

    const { comment } = (await created.json()) as { comment: { bodyHtml: string } };
    expect(comment.bodyHtml).not.toContain("<script");
    expect(comment.bodyHtml).not.toContain("onerror");
    expect(comment.bodyHtml).not.toContain("javascript:");
    expect(comment.bodyHtml, "while ordinary markdown survives").toContain("<code>");

    /*
     * The page is signed in before it is opened. A signed-out reader is now
     * served the comment count and none of the bodies, so without this the
     * sanitised markup under test is never rendered and the assertion below
     * passes for the wrong reason.
     */
    if (!baseURL) throw new Error("baseURL must be set by playwright.config");

    const [cookieName, ...cookieValue] = confirmed.cookie.split("=");
    await page
      .context()
      .addCookies([{ name: cookieName ?? "", value: cookieValue.join("="), url: baseURL }]);

    // And nothing runs once it is on the page.
    await page.goto(PATH);
    await page.locator(".participation").scrollIntoViewIfNeeded();
    await expect(page.locator(".comment").first()).toBeVisible();
    expect(await page.evaluate(() => "__owned" in window)).toBe(false);
  });

  test("a reaction cannot be counted twice by the same reader", async ({ request }) => {
    const press = () =>
      request.post("/api/reactions", {
        headers: { cookie: confirmed.cookie },
        data: { articleSlug: ARTICLE, kind: "like", active: true },
      });

    /*
     * Measured as a change, not as a total. Other readers' reactions to this
     * article are legitimate rows that this test did not put there, and an
     * assertion of `counts.like === 1` is really an assertion that the table
     * was empty, which is a fact about the database rather than about the
     * constraint under test.
     */
    const before = await countReactions(ARTICLE);

    // Concurrent, because the unique index is what has to hold this, not the
    // order three requests happen to arrive in.
    for (const result of await Promise.all([press(), press(), press()])) {
      expect(result.status()).toBe(200);
    }

    expect(await countReactions(ARTICLE), "three presses, one row").toBe(before + 1);

    const state = (await (
      await request.get(`/api/reactions?article=${ARTICLE}`, {
        headers: { cookie: confirmed.cookie },
      })
    ).json()) as { counts: Record<string, number>; mine: string[] };

    expect(state.mine, "and one reaction belonging to this reader").toEqual(["like"]);

    await request.post("/api/reactions", {
      headers: { cookie: confirmed.cookie },
      data: { articleSlug: ARTICLE, kind: "like", active: false },
    });
  });

  test("the same comment submitted twice is one comment", async ({ request }) => {
    const idempotencyKey = `suite-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const send = () =>
      request.post("/api/comments", {
        headers: { cookie: confirmed.cookie },
        data: { articleSlug: ARTICLE, body: "Sent once, delivered twice.", idempotencyKey },
      });

    const first = await send();
    const second = await send();

    expect(first.status()).toBe(201);
    expect(second.status()).toBe(201);

    const firstId = ((await first.json()) as { comment: { id: string } }).comment.id;
    const secondId = ((await second.json()) as { comment: { id: string } }).comment.id;
    expect(secondId, "a retry returns the comment the first attempt made").toBe(firstId);
  });

  test("a thread cannot be nested past the depth the column allows", async ({ request }) => {
    let parentId: string | null = null;

    for (let depth = 0; depth <= 3; depth += 1) {
      const response = await request.post("/api/comments", {
        headers: { cookie: confirmed.cookie },
        data: { articleSlug: ARTICLE, body: `level ${depth}`, parentId },
      });
      expect(response.status(), `level ${depth} must be allowed`).toBe(201);

      const payload = (await response.json()) as { comment: { id: string; depth: number } };
      expect(payload.comment.depth, "depth comes from the parent, never the client").toBe(depth);
      parentId = payload.comment.id;
    }

    const tooDeep = await request.post("/api/comments", {
      headers: { cookie: confirmed.cookie },
      data: { articleSlug: ARTICLE, body: "level 4", parentId },
    });
    expect(tooDeep.status()).toBe(422);
    expect(((await tooDeep.json()) as { reason: string }).reason).toBe("too-deep");
  });

  test("the posting limit stops a flood and says when to come back", async ({ request }) => {
    const post = (n: number) =>
      request.post("/api/comments", {
        headers: { cookie: stranger.cookie },
        data: { articleSlug: ARTICLE, body: `flood ${n}` },
      });

    for (let n = 0; n < 5; n += 1) {
      expect((await post(n)).status(), `comment ${n + 1} is within the limit`).toBe(201);
    }

    const refused = await post(5);
    expect(refused.status()).toBe(429);
    expect(refused.headers()["retry-after"], "a refusal has to say how long").toBeTruthy();
    expect(((await refused.json()) as { reason: string }).reason).toBe("rate-limited");
  });
});
