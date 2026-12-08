import { expect, test } from "./fixtures";

import { type Account, closeDatabase, removeAccount, signUp } from "./participation";

const ARTICLE = "contrast-as-a-build-gate";

/*
 * Two accounts for the file, for the same reason the participation suite uses
 * three: Better Auth rate limits its own sign-up route, so registering a fresh
 * reader per test refuses the run partway through with a 429.
 */
let reader: Account;
let other: Account;
let unconfirmed: Account;

test.beforeAll(async ({ playwright, baseURL }) => {
  /*
   * Room for the sign-up backoff. Better Auth refuses the later registrations
   * in a run with 429, and the harness waits rather than failing, which can
   * take longer than the thirty seconds a hook gets by default.
   */
  test.setTimeout(120_000);

  const request = await playwright.request.newContext(
    baseURL ? { baseURL, extraHTTPHeaders: { origin: baseURL } } : {},
  );
  reader = await signUp(request, "lib-reader", { verified: true });
  other = await signUp(request, "lib-other", { verified: true });
  unconfirmed = await signUp(request, "lib-unconfirmed", { verified: false });
  await request.dispose();
});

test.afterAll(async () => {
  for (const account of [reader, other, unconfirmed]) {
    if (account) await removeAccount(account.email);
  }
  await closeDatabase();
});

test.describe("the comment gate", () => {
  test("a signed-out reader is given the count and never the words", async ({ request }) => {
    const response = await request.get(`/api/comments?article=${ARTICLE}`);
    expect(response.status()).toBe(200);

    const body = (await response.json()) as { locked: boolean; total: number; comments?: unknown };

    expect(body.locked).toBe(true);
    expect(typeof body.total).toBe("number");

    /*
     * The assertion that matters is the absence, not the flag. A build that
     * sends the bodies alongside `locked: true` would satisfy every other
     * check here while shipping the thread to anyone who opens the network
     * tab, which is the failure this gate exists to prevent.
     */
    expect(body.comments).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain("bodyHtml");
  });

  test("a signed-in reader is given the thread itself", async ({ request }) => {
    const response = await request.get(`/api/comments?article=${ARTICLE}`, {
      headers: { cookie: reader.cookie },
    });
    expect(response.status()).toBe(200);

    const body = (await response.json()) as { locked: boolean; comments: unknown[] };
    expect(body.locked).toBe(false);
    expect(Array.isArray(body.comments)).toBe(true);
  });

  test("the page a signed-out reader is served carries no comment text", async ({ page }) => {
    await page.goto(`/writing/${ARTICLE}/`);
    await page.locator(".participation").scrollIntoViewIfNeeded();
    await expect(page.locator(".comments__locked")).toBeVisible();
    await expect(page.locator(".comment__body")).toHaveCount(0);
  });
});

test.describe("the library", () => {
  test("a reader with no account cannot read or write one", async ({ request, baseURL }) => {
    expect((await request.get("/api/library")).status()).toBe(401);

    const write = await request.post("/api/library", {
      headers: baseURL ? { origin: baseURL } : {},
      data: { action: "save", article: ARTICLE, saved: true },
    });
    expect(write.status()).toBe(401);
  });

  test("saving is idempotent and reversible", async ({ request, baseURL }) => {
    const headers = { cookie: reader.cookie, ...(baseURL ? { origin: baseURL } : {}) };

    for (const _ of [0, 1]) {
      const save = await request.post("/api/library", {
        headers,
        data: { action: "save", article: ARTICLE, saved: true },
      });
      expect(save.status()).toBe(200);
    }

    const after = await request.get("/api/library", { headers });
    const body = (await after.json()) as { saved: { articleSlug: string }[] };

    /*
     * Pressing save twice must leave one row, not two. The unique index is
     * what enforces it; this is the test that would go red if the index or
     * the conflict clause were dropped.
     */
    expect(body.saved.filter((entry) => entry.articleSlug === ARTICLE)).toHaveLength(1);

    const remove = await request.post("/api/library", {
      headers,
      data: { action: "save", article: ARTICLE, saved: false },
    });
    expect(remove.status()).toBe(200);

    const final = await request.get("/api/library", { headers });
    const finalBody = (await final.json()) as { saved: { articleSlug: string }[] };
    expect(finalBody.saved.some((entry) => entry.articleSlug === ARTICLE)).toBe(false);
  });

  test("one reader's library never contains another's", async ({ request, baseURL }) => {
    const mine = { cookie: reader.cookie, ...(baseURL ? { origin: baseURL } : {}) };
    const theirs = { cookie: other.cookie, ...(baseURL ? { origin: baseURL } : {}) };

    await request.post("/api/library", {
      headers: mine,
      data: { action: "save", article: ARTICLE, saved: true },
    });

    const response = await request.get("/api/library", { headers: theirs });
    const body = (await response.json()) as { saved: { articleSlug: string }[] };

    expect(body.saved.some((entry) => entry.articleSlug === ARTICLE)).toBe(false);
  });

  test("an unknown article cannot be saved", async ({ request, baseURL }) => {
    const headers = { cookie: reader.cookie, ...(baseURL ? { origin: baseURL } : {}) };

    // Not a slug at all: refused at the boundary since R01, before any lookup.
    const malformed = await request.post("/api/library", {
      headers,
      data: { action: "save", article: "../../etc/passwd", saved: true },
    });
    expect(malformed.status()).toBe(400);

    // Shaped like a slug, but no such article is published.
    const unknown = await request.post("/api/library", {
      headers,
      data: { action: "save", article: "an-article-that-does-not-exist", saved: true },
    });
    expect(unknown.status()).toBe(404);
  });

  test("an unconfirmed address may keep a private note but not speak", async ({
    request,
    baseURL,
  }) => {
    const headers = { cookie: unconfirmed.cookie, ...(baseURL ? { origin: baseURL } : {}) };

    /*
     * The split this suite exists to pin down. Saving is private to one
     * reader, so it is allowed before the inbox round trip; commenting is
     * public, so it is not. A change that made the gate uniform would break
     * exactly one of these two lines.
     */
    const save = await request.post("/api/library", {
      headers,
      data: { action: "save", article: ARTICLE, saved: true },
    });
    expect(save.status()).toBe(200);

    const comment = await request.post("/api/comments", {
      headers,
      data: { articleSlug: ARTICLE, body: "hello", parentId: null, idempotencyKey: null },
    });
    expect(comment.status()).toBe(403);
    expect(await comment.text()).toMatch(/confirm/i);
  });

  test("reaching the end of an article records it once", async ({ request, baseURL }) => {
    const headers = { cookie: reader.cookie, ...(baseURL ? { origin: baseURL } : {}) };

    for (const _ of [0, 1]) {
      const response = await request.post("/api/library", {
        headers,
        data: { action: "read", article: ARTICLE },
      });
      expect(response.status()).toBe(200);
    }

    const after = await request.get("/api/library", { headers });
    const body = (await after.json()) as { read: { articleSlug: string }[] };
    expect(body.read.filter((entry) => entry.articleSlug === ARTICLE)).toHaveLength(1);
  });
});

test.describe("the notification preference", () => {
  test("it cannot be changed without an account", async ({ request }) => {
    /*
     * No Origin header, because a browser sends none when it submits a
     * same-origin form by navigation. Setting one here made the built server
     * answer 403 "Cross-site POST form submissions are forbidden" before the
     * route ran, so the test was measuring Astro's CSRF check against a
     * request shape no browser produces rather than this route's refusal.
     */
    const response = await request.post("/api/preferences", {
      form: { notifyOnReply: "on" },
      maxRedirects: 0,
    });

    /*
     * A redirect to the account page, not a 200. The route refuses by sending
     * an anonymous caller somewhere to sign in rather than by writing a row
     * for nobody.
     */
    expect(response.status()).toBe(303);
    expect(response.headers()["location"]).toBe("/account/");
  });
});
