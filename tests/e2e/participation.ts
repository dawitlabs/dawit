import { Pool } from "pg";
import type { APIRequestContext } from "@playwright/test";

/**
 * Test harness for the participation gates.
 *
 * Accounts are made through the real sign-up endpoint rather than by writing
 * rows, so the identity under test is one Better Auth actually issued. Only
 * the confirmation is forced, because the alternative is reading a token out
 * of an email this deployment cannot send.
 */
const CONNECTION =
  process.env["E2E_DATABASE_URL"] ?? "postgresql://blog:blog@localhost:55433/blog_e2e_test";

export type Account = { email: string; name: string; cookie: string };

let pool: Pool | undefined;

function db(): Pool {
  pool ??= new Pool({ connectionString: CONNECTION, max: 2 });
  return pool;
}

export async function closeDatabase(): Promise<void> {
  await pool?.end();
  pool = undefined;
}

/** A unique address per run, so parallel projects never collide on one row. */
function uniqueEmail(label: string): string {
  return `e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;
}

export async function signUp(
  request: APIRequestContext,
  label: string,
  options: { verified: boolean },
): Promise<Account> {
  const email = uniqueEmail(label);
  const name = `Test ${label}`;

  /*
   * Backs off on 429 rather than failing.
   *
   * Better Auth rate limits its own sign-up route by IP, and every account in
   * this suite comes from one. Two spec files times two projects is twelve
   * registrations inside the window, so the later ones were refused and the
   * run reported a broken gate when what it had actually hit was a working
   * limiter. Waiting is the honest fix: loosening the production limit so the
   * tests fit would weaken the real thing to suit the harness.
   */
  let response = await request.post("/api/auth/sign-up/email", {
    data: { email, name, password: "a-sufficiently-long-test-passphrase" },
  });

  for (let attempt = 0; response.status() === 429 && attempt < 5; attempt += 1) {
    const retryAfter = Number(response.headers()["retry-after"] ?? "0");
    const waitMs = (Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 12) * 1000;
    await new Promise((resolve) => setTimeout(resolve, waitMs));

    response = await request.post("/api/auth/sign-up/email", {
      data: { email, name, password: "a-sufficiently-long-test-passphrase" },
    });
  }

  if (!response.ok()) {
    throw new Error(`sign-up failed: ${response.status()} ${await response.text()}`);
  }

  const setCookie = response.headersArray().filter((h) => h.name.toLowerCase() === "set-cookie");
  const session = setCookie.map((h) => h.value).find((v) => v.startsWith("blog.session_token="));
  if (!session) throw new Error("sign-up returned no session cookie");

  if (options.verified) {
    await db().query(`update "user" set email_verified = true where email = $1`, [email]);
  }

  return { email, name, cookie: session.split(";")[0] ?? "" };
}

/**
 * Everything this run created, so a test database does not accumulate it.
 *
 * Tombstones the account's comments first, as the product's own deletion
 * does: the schema refuses to delete a user who still has visible comments,
 * so other accounts' replies can never be taken with it.
 */
export async function removeAccount(email: string): Promise<void> {
  await db().query(
    `update comment set status = 'deleted', body = '', body_html = '', author_id = null
     where author_id = (select id from "user" where email = $1)`,
    [email],
  );
  await db().query(`delete from "user" where email = $1`, [email]);
}

export async function countComments(articleSlug: string): Promise<number> {
  const { rows } = await db().query<{ total: string }>(
    `select count(*)::text as total from comment where article_slug = $1 and status = 'visible'`,
    [articleSlug],
  );
  return Number(rows[0]?.total ?? 0);
}

export async function countReactions(articleSlug: string): Promise<number> {
  const { rows } = await db().query<{ total: string }>(
    `select count(*)::text as total from reaction where article_slug = $1`,
    [articleSlug],
  );
  return Number(rows[0]?.total ?? 0);
}

/**
 * Removes an account's comments and its comment quota.
 *
 * A suite that reuses one account to avoid tripping the sign-up limit trips
 * the comment limit instead. Resetting both between tests is honest: the
 * limiter is asserted on purpose in its own test rather than being exercised
 * accidentally by every other one.
 */
export async function clearComments(email: string): Promise<void> {
  /*
   * The schema protects a comment that has replies or a moderation record
   * (RESTRICT), so those become tombstones, exactly as an account deletion
   * leaves them; every other comment is deleted outright.
   */
  await db().query(
    `update comment set status = 'deleted', body = '', body_html = '', author_id = null, idempotency_key = null
     where author_id = (select id from "user" where email = $1)
       and (exists (select 1 from comment child where child.parent_id = comment.id)
            or exists (select 1 from moderation_action m where m.comment_id = comment.id))`,
    [email],
  );
  await db().query(
    `delete from comment where author_id in (select id from "user" where email = $1)`,
    [email],
  );
  await db().query(
    `delete from request_quota where key = 'comment:' || (select id from "user" where email = $1)`,
    [email],
  );
}

/** Runs one parameterised statement against the e2e database. */
export async function query<T extends Record<string, unknown>>(
  text: string,
  values: unknown[] = [],
): Promise<T[]> {
  const { rows } = await db().query<T>(text, values);
  return rows;
}
