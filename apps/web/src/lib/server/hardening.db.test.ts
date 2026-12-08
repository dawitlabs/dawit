import { createServer, type Server } from "node:net";

import { eq, sql } from "drizzle-orm";
import { Pool } from "pg";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";

import { makeComment, makeUser, resetTables, testDatabase } from "../../test/db";
import { deleteAccount } from "./account";
import { createComment, listComments } from "./comments";
import { pingDatabase } from "./db";
import { comment, moderationAction, reaction, savedArticle, session, user } from "./db/schema";
import { checkHealth } from "./health";
import { setMailTransport, type MailTransport } from "./mail";
import { isModerator, moderateComment } from "./moderation";
import { notifyReply } from "./notifications";
import { consumeQuota, QUOTAS } from "./rate-limit";

const db = testDatabase();
const ARTICLE = "contrast-as-a-build-gate";
const OTHER_ARTICLE = "vite-8-ships-rolldown";

beforeEach(async () => {
  await resetTables(db);
});

describe("account deletion", () => {
  it("keeps other readers' replies and tombstones the deleted reader's words", async () => {
    const leaving = await makeUser(db);
    const staying = await makeUser(db);
    const parent = await makeComment(db, { authorId: leaving });
    const reply = await makeComment(db, { authorId: staying, parentId: parent, depth: 1 });
    const replyToReply = await makeComment(db, { authorId: leaving, parentId: reply, depth: 2 });

    const result = await deleteAccount(db, leaving);
    expect(result).toEqual({ deleted: true, tombstoned: 2 });

    const rows = await db.select().from(comment);
    const byId = new Map(rows.map((row) => [row.id, row]));
    expect(byId.get(reply)).toMatchObject({
      authorId: staying,
      status: "visible",
      parentId: parent,
    });
    for (const id of [parent, replyToReply]) {
      expect(byId.get(id)).toMatchObject({
        authorId: null,
        status: "deleted",
        body: "",
        bodyHtml: "",
      });
    }

    const thread = await listComments(ARTICLE, staying);
    expect(thread.map((entry) => [entry.id, entry.author === null])).toEqual([
      [parent, true],
      [reply, false],
    ]);
  });

  it("removes private data and every session with the account", async () => {
    const id = await makeUser(db);
    await db.insert(session).values({
      id: "s1",
      token: "t1",
      userId: id,
      expiresAt: new Date(Date.now() + 86_400_000),
    });
    await db.insert(reaction).values({ articleSlug: ARTICLE, userId: id, kind: "like" });
    await db.insert(savedArticle).values({ articleSlug: ARTICLE, userId: id });

    await deleteAccount(db, id);

    expect(await db.select().from(user).where(eq(user.id, id))).toHaveLength(0);
    expect(await db.select().from(session)).toHaveLength(0);
    expect(await db.select().from(reaction)).toHaveLength(0);
    expect(await db.select().from(savedArticle)).toHaveLength(0);
  });

  it("is safe to repeat", async () => {
    const id = await makeUser(db);
    await deleteAccount(db, id);
    expect(await deleteAccount(db, id)).toEqual({ deleted: false, tombstoned: 0 });
  });

  it("cannot commit a user delete that skipped the tombstone step", async () => {
    const id = await makeUser(db);
    await makeComment(db, { authorId: id });
    await expect(db.delete(user).where(eq(user.id, id))).rejects.toThrow();
    expect(await db.select().from(user).where(eq(user.id, id))).toHaveLength(1);
  });

  it("refuses to hard-delete a comment that has replies", async () => {
    const a = await makeUser(db);
    const b = await makeUser(db);
    const parent = await makeComment(db, { authorId: a });
    await makeComment(db, { authorId: b, parentId: parent, depth: 1 });
    await expect(db.delete(comment).where(eq(comment.id, parent))).rejects.toThrow();
  });
});

describe("comments", () => {
  it("refuses a reply whose parent is on another article", async () => {
    const a = await makeUser(db);
    const parent = await makeComment(db, { authorId: a, articleSlug: OTHER_ARTICLE });
    const result = await createComment({
      articleSlug: ARTICLE,
      authorId: a,
      body: "cross-article",
      parentId: parent,
      idempotencyKey: null,
    });
    expect(result).toEqual({ ok: false, error: "parent-missing" });
  });

  it("reports a replayed submission as not created", async () => {
    const a = await makeUser(db);
    const input = {
      articleSlug: ARTICLE,
      authorId: a,
      body: "once",
      parentId: null,
      idempotencyKey: "key-12345",
    };
    const first = await createComment(input);
    const second = await createComment(input);
    expect(first.ok && first.created).toBe(true);
    expect(second.ok && second.created).toBe(false);
    expect(second.ok && first.ok && second.comment.id === first.comment.id).toBe(true);
  });

  it("filters a foreign avatar and a hostile name already stored in the row", async () => {
    const a = await makeUser(db, { image: "https://tracker.example/p.gif" });
    await db.update(user).set({ name: "x‮evil" }).where(eq(user.id, a));
    await makeComment(db, { authorId: a });
    const [view] = await listComments(ARTICLE, null);
    expect(view?.author).toMatchObject({ image: null, name: "xevil" });
  });
});

describe("moderation", () => {
  it("is allowed only for the configured owner", () => {
    expect(isModerator("test-moderator")).toBe(true);
    expect(isModerator("someone-else")).toBe(false);
  });

  it("hides and restores with an audit row for each, in one transaction", async () => {
    const moderator = await makeUser(db, { id: "test-moderator" });
    const author = await makeUser(db);
    const target = await makeComment(db, { authorId: author });

    expect(
      await moderateComment(db, {
        commentId: target,
        moderatorId: moderator,
        action: "hide",
        reason: "spam",
      }),
    ).toEqual({ ok: true });
    expect((await listComments(ARTICLE, author)).length).toBe(0);
    expect((await listComments(ARTICLE, moderator, { revealHidden: true }))[0]?.status).toBe(
      "hidden",
    );

    expect(
      await moderateComment(db, {
        commentId: target,
        moderatorId: moderator,
        action: "restore",
        reason: null,
      }),
    ).toEqual({ ok: true });
    expect((await listComments(ARTICLE, author))[0]?.status).toBe("visible");

    const audit = await db.select().from(moderationAction).orderBy(moderationAction.createdAt);
    expect(audit.map((row) => row.action)).toEqual(["hide", "restore"]);
  });

  it("will not restore a comment its author deleted", async () => {
    const author = await makeUser(db);
    const target = await makeComment(db, { authorId: author });
    await db
      .update(comment)
      .set({ status: "deleted", body: "", bodyHtml: "" })
      .where(eq(comment.id, target));
    expect(
      await moderateComment(db, {
        commentId: target,
        moderatorId: "test-moderator",
        action: "restore",
        reason: null,
      }),
    ).toEqual({ ok: false, error: "not-found" });
    expect(await db.select().from(moderationAction)).toHaveLength(0);
  });
});

describe("rate limiting", () => {
  it("allows exactly max requests when they all arrive at once", async () => {
    const quota = { name: "concurrency", max: 5, windowSeconds: 600 };
    const now = new Date("2026-12-08T12:00:30Z");
    const results = await Promise.all(
      Array.from({ length: 25 }, () => consumeQuota(db, quota, "reader-1", now)),
    );
    expect(results.filter((result) => result.allowed)).toHaveLength(5);
    const [row] = (
      await db.execute(sql`select count from request_quota where key = 'concurrency:reader-1'`)
    ).rows;
    expect(Number(row?.["count"])).toBe(25);
  });

  it("opens a new window and keeps subjects apart", async () => {
    const quota = QUOTAS.comment;
    const t0 = new Date("2026-12-08T12:00:00Z");
    // Sequential on purpose: this fills the window one request at a time.
    for (let i = 0; i < quota.max; i += 1) {
      // oxlint-disable-next-line no-await-in-loop
      await consumeQuota(db, quota, "a", t0);
    }
    expect((await consumeQuota(db, quota, "a", t0)).allowed).toBe(false);
    expect((await consumeQuota(db, quota, "b", t0)).allowed).toBe(true);
    const next = new Date(t0.getTime() + quota.windowSeconds * 1000);
    expect((await consumeQuota(db, quota, "a", next)).allowed).toBe(true);
  });
});

async function makeThread() {
  const author = await makeUser(db);
  const replier = await makeUser(db);
  const parent = await makeComment(db, { authorId: author });
  return { author, replier, parent };
}

const refuseToSend: MailTransport = async () => {
  throw new Error("must not be called");
};

describe("reply notifications", () => {
  let restore: (() => void) | undefined;
  afterEach(() => restore?.());

  it("sends once through the provider and reports acceptance, not delivery", async () => {
    const sent: string[] = [];
    restore = setMailTransport(async (message) => {
      sent.push(message.subject);
      return { id: "msg_1" };
    });
    const { replier, parent } = await makeThread();
    const outcome = await notifyReply({
      parentId: parent,
      replierName: "B",
      replierId: replier,
      articleSlug: ARTICLE,
    });
    expect(outcome).toEqual({ status: "accepted", id: "msg_1" });
    expect(sent).toEqual(["B replied to your comment"]);
  });

  it("reports a provider rejection and a provider outage without throwing", async () => {
    const { replier, parent } = await makeThread();
    restore = setMailTransport(async () => ({ error: "validation_error" }));
    expect(
      await notifyReply({
        parentId: parent,
        replierName: "B",
        replierId: replier,
        articleSlug: ARTICLE,
      }),
    ).toEqual({ status: "rejected", reason: "validation_error" });

    restore();
    restore = setMailTransport(async () => {
      throw new Error("ECONNRESET");
    });
    expect(
      await notifyReply({
        parentId: parent,
        replierName: "B",
        replierId: replier,
        articleSlug: ARTICLE,
      }),
    ).toEqual({ status: "failed" });
  });

  it("skips self-replies, opted-out and unverified authors, and tombstoned parents", async () => {
    restore = setMailTransport(refuseToSend);
    const { author, replier, parent } = await makeThread();
    const call = (who: string) =>
      notifyReply({ parentId: parent, replierName: "X", replierId: who, articleSlug: ARTICLE });

    expect(await call(author)).toEqual({ status: "skipped", reason: "self-reply" });
    await db.update(user).set({ notifyOnReply: false }).where(eq(user.id, author));
    expect(await call(replier)).toEqual({ status: "skipped", reason: "opted-out" });
    await db
      .update(user)
      .set({ notifyOnReply: true, emailVerified: false })
      .where(eq(user.id, author));
    expect(await call(replier)).toEqual({ status: "skipped", reason: "unverified" });
    await deleteAccount(db, author);
    expect(await call(replier)).toEqual({ status: "skipped", reason: "no-parent" });
  });
});

describe("health against real connections", () => {
  let silent: Server | undefined;
  afterAll(() => silent?.close());

  it("is ok against the test database", async () => {
    expect(await checkHealth(() => pingDatabase())).toEqual({
      status: "ok",
      checks: { database: "ok" },
    });
  });

  it("is unavailable when nothing listens", async () => {
    const pool = new Pool({
      connectionString: "postgresql://u:p@127.0.0.1:1/x",
      connectionTimeoutMillis: 2000,
    });
    const report = await checkHealth(async () => void (await pool.query("select 1")));
    await pool.end();
    expect(report.checks.database).toBe("unavailable");
  });

  it("is unavailable for a malformed connection string", async () => {
    const report = await checkHealth(async () => {
      const pool = new Pool({ connectionString: "postgresql://%zz@/" });
      try {
        await pool.query("select 1");
      } finally {
        await pool.end();
      }
    });
    expect(report.checks.database).toBe("unavailable");
  });

  it("times out against a server that accepts and never answers", async () => {
    silent = createServer(() => {});
    await new Promise<void>((resolve) => silent?.listen(0, "127.0.0.1", resolve));
    const address = silent.address();
    const port = typeof address === "object" && address ? address.port : 0;
    const pool = new Pool({
      connectionString: `postgresql://u:p@127.0.0.1:${port}/x`,
      connectionTimeoutMillis: 10_000,
    });

    const started = Date.now();
    const report = await checkHealth(async () => void (await pool.query("select 1")), 300);
    expect(report.checks.database).toBe("timeout");
    expect(Date.now() - started).toBeLessThan(2000);
    void pool.end().catch(() => {});
  });
});
