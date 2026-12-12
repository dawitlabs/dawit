import { desc, eq } from "drizzle-orm";

import { getDatabase } from "./db";
import { articleDraft, type DraftContent } from "./db/schema";

/**
 * Articles being written. They are here and not in the repository because
 * the repository is public: a draft committed to it is a draft published.
 */
export type Draft = {
  id: string;
  /** The published article this revises, or null for a new one. */
  article: string | null;
  content: DraftContent;
  updatedAt: Date;
};

export async function listDrafts(): Promise<Draft[]> {
  const db = getDatabase();
  return db ? await db.select().from(articleDraft).orderBy(desc(articleDraft.updatedAt)) : [];
}

export async function draftById(id: string): Promise<Draft | null> {
  const rows = await getDatabase()?.select().from(articleDraft).where(eq(articleDraft.id, id));
  return rows?.[0] ?? null;
}

export async function draftOf(article: string): Promise<Draft | null> {
  const rows = await getDatabase()
    ?.select()
    .from(articleDraft)
    .where(eq(articleDraft.article, article));
  return rows?.[0] ?? null;
}

/** The id is made by the editor, so a save repeated after a lost answer is the same draft. */
export async function saveDraft(draft: Omit<Draft, "updatedAt">): Promise<void> {
  const db = getDatabase();
  if (!db) throw new Error("No database: a draft cannot be saved.");
  const changed = { content: draft.content, updatedAt: new Date() };
  await db
    .insert(articleDraft)
    .values({ ...draft, ...changed })
    .onConflictDoUpdate({ target: articleDraft.id, set: changed });
}

export async function deleteDraft(id: string): Promise<boolean> {
  const rows = await getDatabase()
    ?.delete(articleDraft)
    .where(eq(articleDraft.id, id))
    .returning({ id: articleDraft.id });
  return (rows?.length ?? 0) > 0;
}
