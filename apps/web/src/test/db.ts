import { sql } from "drizzle-orm";

import { getDatabase, type Database } from "../lib/server/db";
import { comment, user } from "../lib/server/db/schema";

/** The database under test. Throws rather than returning null: these tests need one. */
export function testDatabase(): Database {
  const db = getDatabase();
  if (!db) throw new Error("No database: run under vitest.db.config.ts with TEST_DATABASE_URL");
  return db;
}

let sequence = 0;

export async function makeUser(
  db: Database,
  overrides: { id?: string; verified?: boolean; image?: string | null } = {},
): Promise<string> {
  sequence += 1;
  const id = overrides.id ?? `user-${Date.now()}-${sequence}`;
  await db.insert(user).values({
    id,
    name: `Reader ${sequence}`,
    email: `${id}@example.test`,
    emailVerified: overrides.verified ?? true,
    image: overrides.image ?? null,
  });
  return id;
}

export async function makeComment(
  db: Database,
  input: { authorId: string; articleSlug?: string; parentId?: string | null; depth?: number },
): Promise<string> {
  const [row] = await db
    .insert(comment)
    .values({
      articleSlug: input.articleSlug ?? "contrast-as-a-build-gate",
      authorId: input.authorId,
      parentId: input.parentId ?? null,
      depth: input.depth ?? 0,
      body: "text",
      bodyHtml: "<p>text</p>",
    })
    .returning({ id: comment.id });
  if (!row) throw new Error("comment insert returned nothing");
  return row.id;
}

export async function resetTables(db: Database): Promise<void> {
  await db.execute(sql`
    truncate moderation_action, comment, reaction, saved_article, read_article,
      session, account, verification, request_quota, rate_limit, web_vital_bucket, "user"
    restart identity cascade
  `);
}
