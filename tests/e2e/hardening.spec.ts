import type { APIRequestContext } from "@playwright/test";

import { expect, test } from "./fixtures";
import {
  type Account,
  clearComments,
  closeDatabase,
  countComments,
  query,
  removeAccount,
  signUp,
} from "./participation";

/**
 * R01 negative tests: every write the hardening round closed, attempted.
 *
 * API-level checks do not depend on the viewport, so they run in the desktop
 * project only; the skip is declared here, with its reason, and appears in the
 * run's skipped count. The browser checks (CSP, account page) run in both.
 */
const ARTICLE = "contrast-as-a-build-gate";
const OTHER_ARTICLE = "vite-8-ships-rolldown";

let author: Account;
let replier: Account;
let unconfirmed: Account;

test.beforeAll(async ({ playwright, baseURL }) => {
  test.setTimeout(180_000);
  const request = await playwright.request.newContext(
    baseURL ? { baseURL, extraHTTPHeaders: { origin: baseURL } } : {},
  );
  author = await signUp(request, "hardening-author", { verified: true });
  replier = await signUp(request, "hardening-replier", { verified: true });
  unconfirmed = await signUp(request, "hardening-unconfirmed", { verified: false });
  await request.dispose();
});

test.beforeEach(async () => {
  for (const account of [author, replier]) await clearComments(account.email);
});

test.afterAll(async () => {
  for (const account of [author, replier, unconfirmed]) {
    if (account) await removeAccount(account.email);
  }
  await closeDatabase();
});

const as = (account: Account, origin?: string) => ({
  cookie: account.cookie,
  ...(origin ? { origin } : {}),
});

async function postComment(
  request: APIRequestContext,
  account: Account,
  body: Record<string, unknown>,
) {
  return request.post("/api/comments", {
    headers: as(account),
    data: { articleSlug: ARTICLE, body: "a comment", ...body },
  });
}

test.describe("API boundary", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1024, "viewport-independent; desktop only");

  test("design labs are not in the production build", async ({ request }) => {
    for (const path of [
      "/studio/round-02c/",
      "/studio/round-02b/a/",
      "/motion/",
      "/studio/fonts/Geist-Variable.full.woff2",
    ]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });

  test("health answers 200, uncached, naming only the state", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(await response.json()).toEqual({ status: "ok", checks: { database: "ok" } });
  });

  test("anonymous DELETE is refused", async ({ request }) => {
    const response = await request.delete("/api/comments", {
      data: { id: "00000000-0000-4000-8000-000000000000" },
    });
    expect(response.status()).toBe(401);
  });

  test("an unconfirmed account cannot react", async ({ request }) => {
    const response = await request.post("/api/reactions", {
      headers: as(unconfirmed),
      data: { articleSlug: ARTICLE, kind: "like", active: true },
    });
    expect(response.status()).toBe(403);
    expect(((await response.json()) as { reason: string }).reason).toBe("unverified");
  });

  test("a cross-origin POST is refused before it reaches the handler", async ({ request }) => {
    const before = await countComments(ARTICLE);
    const response = await request.post("/api/comments", {
      headers: as(author, "https://evil.example"),
      data: { articleSlug: ARTICLE, body: "forged" },
    });
    expect(response.status()).toBe(403);
    expect(await countComments(ARTICLE)).toBe(before);
  });

  test("malformed, oversized and over-specified bodies are refused", async ({ request }) => {
    const malformed = await request.post("/api/comments", {
      headers: { ...as(author), "content-type": "application/json" },
      data: "{not json",
    });
    expect(malformed.status()).toBe(400);

    const oversized = await postComment(request, author, { body: "x".repeat(40 * 1024) });
    expect(oversized.status()).toBe(413);

    const extra = await postComment(request, author, { authorId: replier.email });
    expect(extra.status()).toBe(400);

    const badSlug = await postComment(request, author, { articleSlug: "../../etc/passwd" });
    expect(badSlug.status()).toBe(400);
  });

  test("a reply cannot hang off a comment on another article", async ({ request }) => {
    const elsewhere = await request.post("/api/comments", {
      headers: as(author),
      data: { articleSlug: OTHER_ARTICLE, body: "on the other article" },
    });
    expect(elsewhere.status()).toBe(201);
    const { comment } = (await elsewhere.json()) as { comment: { id: string } };

    const reply = await postComment(request, replier, {
      parentId: comment.id,
      body: "crossing over",
    });
    expect(reply.status()).toBe(400);
    expect(((await reply.json()) as { reason: string }).reason).toBe("parent-missing");
  });

  test("the comment limit holds under concurrent posts", async ({ request }) => {
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, i) => postComment(request, author, { body: `burst ${i}` })),
    );
    const statuses = results.map((response) => response.status()).toSorted();
    expect(statuses.filter((status) => status === 201)).toHaveLength(5);
    expect(statuses.filter((status) => status === 429)).toHaveLength(3);
  });

  test("profile updates through Better Auth are closed", async ({ request }) => {
    const response = await request.post("/api/auth/update-user", {
      headers: as(author),
      data: { image: "https://tracker.example/pixel.gif", name: "Dawit (admin)" },
    });
    expect(response.status()).toBe(404);
  });

  test("a stored foreign avatar is never rendered to other readers", async ({ request }) => {
    await query(`update "user" set image = $1 where email = $2`, [
      "https://tracker.example/pixel.gif",
      author.email,
    ]);
    await postComment(request, author, { body: "with a pixel" });
    const thread = await request.get(`/api/comments?article=${ARTICLE}`, { headers: as(replier) });
    const { comments } = (await thread.json()) as {
      comments: { author: { image: string | null } | null }[];
    };
    expect(comments.length).toBeGreaterThan(0);
    for (const entry of comments) expect(entry.author?.image ?? null).toBeNull();
  });

  test("moderation is refused to everyone but the owner", async ({ request }) => {
    const posted = await postComment(request, author, { body: "please hide me" });
    const { comment } = (await posted.json()) as { comment: { id: string } };
    const response = await request.post("/api/moderation", {
      headers: as(replier),
      data: { commentId: comment.id, action: "hide" },
    });
    expect(response.status()).toBe(404);
    expect(await countComments(ARTICLE)).toBeGreaterThan(0);
  });

  test("the owner hides and restores, and the audit records both", async ({ request }) => {
    /*
     * The preview server trusts MODERATOR_USER_IDS=e2e-moderator. A user with
     * that id is made here and the replier's session is moved onto it, so the
     * moderator is a real signed-in session rather than a bypass.
     */
    await query(
      `insert into "user"(id, name, email, email_verified) values ('e2e-moderator', 'Owner', 'owner@example.test', true)
       on conflict (id) do nothing`,
    );
    const token = decodeURIComponent(replier.cookie.split("=")[1] ?? "").split(".")[0] ?? "";
    await query(`update session set user_id = 'e2e-moderator' where token = $1`, [token]);

    try {
      const posted = await postComment(request, author, { body: "to be moderated" });
      const { comment } = (await posted.json()) as { comment: { id: string } };

      const hide = await request.post("/api/moderation", {
        headers: as(replier),
        data: { commentId: comment.id, action: "hide", reason: "test" },
      });
      expect(hide.status()).toBe(200);

      const seen = await request.get(`/api/comments?article=${ARTICLE}`, { headers: as(author) });
      const { comments } = (await seen.json()) as { comments: { id: string }[] };
      expect(comments.map((entry) => entry.id)).not.toContain(comment.id);

      const restore = await request.post("/api/moderation", {
        headers: as(replier),
        data: { commentId: comment.id, action: "restore" },
      });
      expect(restore.status()).toBe(200);

      const audit = await query<{ action: string }>(
        `select action from moderation_action where comment_id = $1 order by created_at`,
        [comment.id],
      );
      expect(audit.map((row) => row.action)).toEqual(["hide", "restore"]);
    } finally {
      await query(
        `update session set user_id = (select id from "user" where email = $1) where token = $2`,
        [replier.email, token],
      );
    }
  });
});

test.describe("account deletion", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1024, "viewport-independent; desktop only");

  test("keeps other readers' replies, signs out everywhere, and refuses careless requests", async ({
    playwright,
    baseURL,
    request,
  }) => {
    test.setTimeout(120_000);
    const api = await playwright.request.newContext(
      baseURL ? { baseURL, extraHTTPHeaders: { origin: baseURL } } : {},
    );
    const leaving = await signUp(api, "hardening-leaving", { verified: true });
    await api.dispose();

    const parent = await postComment(request, leaving, { body: "my words" });
    const { comment } = (await parent.json()) as { comment: { id: string } };
    const reply = await postComment(request, replier, { body: "an answer", parentId: comment.id });
    expect(reply.status()).toBe(201);
    const { comment: answer } = (await reply.json()) as { comment: { id: string } };

    const form = (confirm: string) =>
      request.post("/api/account/delete", {
        headers: as(leaving),
        form: { confirm },
        maxRedirects: 0,
      });

    const unconfirmedAttempt = await form("yes");
    expect(unconfirmedAttempt.headers()["location"]).toBe("/account/?delete=confirm#delete");

    const token = decodeURIComponent(leaving.cookie.split("=")[1] ?? "").split(".")[0] ?? "";
    await query(`update session set created_at = now() - interval '2 hours' where token = $1`, [
      token,
    ]);
    const stale = await form("delete my account");
    expect(stale.headers()["location"]).toBe("/account/?delete=reauth#delete");

    await query(`update session set created_at = now() where token = $1`, [token]);
    const deleted = await form("delete my account");
    expect(deleted.status()).toBe(303);
    expect(deleted.headers()["location"]).toBe("/account/?deleted=1");

    const afterwards = await request.get("/api/library", { headers: as(leaving) });
    expect(afterwards.status(), "the old session no longer authenticates").toBe(401);
    const write = await postComment(request, leaving, { body: "from beyond" });
    expect(write.status()).toBe(401);

    const thread = await request.get(`/api/comments?article=${ARTICLE}`, { headers: as(replier) });
    const { comments } = (await thread.json()) as {
      comments: { id: string; author: unknown; bodyHtml: string; parentId: string | null }[];
    };
    const tombstone = comments.find((entry) => entry.id === comment.id);
    expect(tombstone).toMatchObject({ author: null, bodyHtml: "" });
    expect(comments.find((entry) => entry.id === answer.id)).toMatchObject({
      parentId: comment.id,
    });

    const again = await form("delete my account");
    expect(again.headers()["location"], "repeating is harmless").toBe("/account/");
  });
});

test.describe("in the browser", () => {
  test("injected script and a foreign image are blocked by the policy", async ({ page }) => {
    test.info().annotations.push({ type: "csp", description: "violations expected and asserted" });
    await page.goto(`/writing/${ARTICLE}/`);

    await page.evaluate(() => {
      const script = document.createElement("script");
      script.textContent = "window.blogInjected = true";
      document.body.append(script);
      const pixel = document.createElement("img");
      pixel.src = "https://tracker.example/pixel.gif";
      document.body.append(pixel);
    });

    await expect
      .poll(() => page.evaluate(() => (window.blogCspViolations ?? []).map((v) => v.directive)))
      .toEqual(expect.arrayContaining(["script-src-elem", "img-src"]));
    expect(
      await page.evaluate(() => (window as { blogInjected?: boolean }).blogInjected),
    ).toBeUndefined();

    await page.evaluate(() => {
      window.blogCspViolations = [];
    });
  });

  test("with no mail configured, nothing promises an email", async ({ page, context, baseURL }) => {
    await page.goto("/account/");
    await expect(page.getByText("Hear by email")).toHaveCount(0);

    const [name, value] = author.cookie.split("=");
    await context.addCookies([{ name: name ?? "", value: value ?? "", url: baseURL ?? "" }]);
    await page.goto("/account/");
    await expect(page.getByRole("heading", { name: "Delete account" })).toBeVisible();
    await expect(page.getByText("Email me when somebody replies")).toHaveCount(0);
  });
});
