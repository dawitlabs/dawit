import { and, desc, eq, sql } from "drizzle-orm";

import { withoutDiagrams } from "../diagram";
import { getDatabase } from "./db";
import { note } from "./db/schema";
import { renderNoteBody } from "./note-markup";

/**
 * Notes: the short posts written in the admin and published straight to the
 * feed, with no rebuild in between.
 *
 * Every function here returns an empty result rather than throwing when there
 * is no database, so a public page renders without notes instead of failing.
 * The admin is the opposite: it reports the failure, because an editor that
 * silently saves nothing is worse than one that says it cannot.
 */

export type NoteRecord = {
  readonly id: string;
  readonly slug: string;
  readonly body: string;
  readonly bodyHtml: string;
  readonly persona: string;
  readonly tags: readonly string[];
  readonly link: string | null;
  readonly status: "draft" | "published";
  readonly publishedAt: Date | null;
  readonly updatedAt: Date;
};

export type NoteInput = {
  readonly body: string;
  readonly persona: string;
  readonly tags: readonly string[];
  readonly link: string | null;
  readonly publish: boolean;
  /** Only honoured on first publish; a published note keeps its date. */
  readonly publishedAt?: Date | undefined;
};

/**
 * A note's address, taken from its first line.
 *
 * Frozen after the first publish: a slug that followed an edit would break
 * every link to the note that already exists, including the one in somebody
 * else's feed reader.
 */
export function slugify(body: string): string {
  const firstLine = body.split("\n").find((line) => line.trim().length > 0) ?? "";
  const base = firstLine
    .toLowerCase()
    .replace(/[`*_~>#[\]()]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  /* A note of pure punctuation still needs an address. */
  return base || `note-${Date.now().toString(36)}`;
}

function toRecord(row: typeof note.$inferSelect): NoteRecord {
  return {
    id: row.id,
    slug: row.slug,
    body: row.body,
    bodyHtml: row.bodyHtml,
    persona: row.persona,
    tags: row.tags,
    link: row.link,
    status: row.status === "published" ? "published" : "draft",
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
  };
}

/** A note has no title, so the studio shows its first non-empty line. */
export function noteTitle(body: string): string {
  return (
    withoutDiagrams(body)
      .split("\n")
      .find((line) => line.trim() !== "")
      ?.trim()
      .slice(0, 90) ?? "(empty)"
  );
}

/** Published notes, newest first. What the public feed reads. */
export async function publishedNotes(): Promise<NoteRecord[]> {
  const db = getDatabase();
  if (db === null) return [];

  const rows = await db
    .select()
    .from(note)
    .where(and(eq(note.status, "published"), sql`${note.publishedAt} <= now()`))
    .orderBy(desc(note.publishedAt));

  return rows.map(toRecord);
}

/** Every note, drafts included. The admin's list. */
export async function allNotes(): Promise<NoteRecord[]> {
  const db = getDatabase();
  if (db === null) return [];

  const rows = await db
    .select()
    .from(note)
    .orderBy(desc(sql`coalesce(${note.publishedAt}, ${note.createdAt})`));

  return rows.map(toRecord);
}

export async function noteBySlug(slug: string): Promise<NoteRecord | null> {
  const db = getDatabase();
  if (db === null) return null;

  const rows = await db.select().from(note).where(eq(note.slug, slug)).limit(1);
  const row = rows[0];
  return row ? toRecord(row) : null;
}

export async function noteById(id: string): Promise<NoteRecord | null> {
  const db = getDatabase();
  if (db === null) return null;

  const rows = await db.select().from(note).where(eq(note.id, id)).limit(1);
  const row = rows[0];
  return row ? toRecord(row) : null;
}

/**
 * A free slug, by adding a suffix until one is.
 *
 * Bounded rather than looping: a slug that is still taken after a handful of
 * tries means something is wrong with the generator, and spinning on the
 * database is a worse way to find that out than failing.
 */
async function freeSlug(base: string): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    /* Sequential on purpose: each try depends on the previous one being
       taken, so these cannot be run in parallel. Bounded at twenty. */
    const taken = await noteBySlug(candidate);
    if (taken === null) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function createNote(input: NoteInput): Promise<NoteRecord> {
  const db = getDatabase();
  if (db === null) throw new Error("No database: a note cannot be saved.");

  const slug = await freeSlug(slugify(withoutDiagrams(input.body)));
  const publishedAt = input.publish ? (input.publishedAt ?? new Date()) : null;

  const rows = await db
    .insert(note)
    .values({
      slug,
      body: input.body,
      bodyHtml: await renderNoteBody(input.body),
      persona: input.persona,
      tags: [...input.tags],
      link: input.link,
      status: input.publish ? "published" : "draft",
      publishedAt,
    })
    .returning();

  const row = rows[0];
  if (row === undefined) throw new Error("The note was not saved.");
  return toRecord(row);
}

export async function updateNote(id: string, input: NoteInput): Promise<NoteRecord> {
  const db = getDatabase();
  if (db === null) throw new Error("No database: a note cannot be saved.");

  const existing = await noteById(id);
  if (existing === null) throw new Error("No note with that id.");

  /* A published note keeps the date it went out; a draft takes one now. */
  const publishedAt = input.publish
    ? (existing.publishedAt ?? input.publishedAt ?? new Date())
    : null;

  const rows = await db
    .update(note)
    .set({
      body: input.body,
      bodyHtml: await renderNoteBody(input.body),
      persona: input.persona,
      tags: [...input.tags],
      link: input.link,
      status: input.publish ? "published" : "draft",
      publishedAt,
      updatedAt: new Date(),
    })
    .where(eq(note.id, id))
    .returning();

  const row = rows[0];
  if (row === undefined) throw new Error("The note was not saved.");
  return toRecord(row);
}

export async function deleteNote(id: string): Promise<boolean> {
  const db = getDatabase();
  if (db === null) return false;

  const rows = await db.delete(note).where(eq(note.id, id)).returning({ id: note.id });
  return rows.length > 0;
}
