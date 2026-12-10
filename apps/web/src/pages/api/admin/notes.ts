import type { APIRoute } from "astro";
import { z } from "zod";

import { personas } from "../../../data/personas";
import { createNote, deleteNote, updateNote } from "../../../lib/server/notes";
import { requireAdminApi } from "../../../lib/server/studio";

export const prerender = false;

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  });

/**
 * A note's shape, validated at the boundary.
 *
 * The persona is checked against the registry rather than accepted as any
 * string: a note whose persona does not resolve would render with nobody's
 * name against it, and the feed would throw on every request afterwards.
 */
const personaIds = personas.map((persona) => persona.id) as [string, ...string[]];

const noteBody = z.object({
  id: z.uuid().optional(),
  body: z.string().trim().min(1, "A note needs something in it.").max(10_000),
  persona: z.enum(personaIds),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  link: z.union([z.url(), z.literal("")]).nullish(),
  publish: z.boolean().default(false),
});

export const POST: APIRoute = async ({ request }) => {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const parsed = noteBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return json({ error: z.flattenError(parsed.error).fieldErrors }, 400);
  }

  const { id, link, ...rest } = parsed.data;
  const input = { ...rest, link: link === "" || link === null || link === undefined ? null : link };

  try {
    const saved = id ? await updateNote(id, input) : await createNote(input);
    return json({ note: saved });
  } catch (error) {
    /* The message is the author's own, never the database's. */
    const message = error instanceof Error ? error.message : "The note was not saved.";
    return json({ error: message }, 500);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const parsed = z.object({ id: z.uuid() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Which note?" }, 400);

  const removed = await deleteNote(parsed.data.id);
  return removed ? json({ ok: true }) : json({ error: "No note with that id." }, 404);
};
