import type { APIRoute } from "astro";
import { z } from "zod";

import { REACTION_KINDS } from "../../lib/server/db/schema";
import { bodyError, json, readJsonBody } from "../../lib/server/http";
import { authorizeWrite, getViewer } from "../../lib/server/participation";
import { QUOTAS } from "../../lib/server/rate-limit";
import { getReactionState, setReaction } from "../../lib/server/reactions";
import { articleSlug } from "../../lib/server/validation";

export const prerender = false;

const setBody = z.strictObject({
  articleSlug,
  kind: z.enum(REACTION_KINDS),
  active: z.boolean(),
});

export const GET: APIRoute = async ({ request, url }) => {
  const parsed = articleSlug.safeParse(url.searchParams.get("article"));
  if (!parsed.success) return json({ error: "Unknown article." }, 400);

  const viewer = await getViewer(request);
  const viewerId = viewer.state === "signed-in" ? viewer.user.id : null;

  return json(await getReactionState(parsed.data, viewerId), 200, {
    // Carries which reactions are this reader's own, so it is theirs alone.
    "cache-control": "private, no-store",
  });
};

export const POST: APIRoute = async ({ request }) => {
  const body = await readJsonBody(request);
  if (!body.ok) return bodyError(body.reason);
  const parsed = setBody.safeParse(body.value);
  if (!parsed.success) return json({ error: "That reaction could not be read." }, 400);

  /*
   * Limited even though the unique index caps a reader at one row per article
   * per kind: a loop toggling one reaction is still a write per request, and
   * sixty a minute is far beyond what a person pressing a button does.
   */
  const gate = await authorizeWrite(request, {
    articleSlug: parsed.data.articleSlug,
    quota: QUOTAS.reaction,
  });
  if (!gate.allowed) {
    return json({ error: gate.denial.message, reason: gate.denial.reason }, gate.denial.status);
  }

  return json(
    await setReaction({
      articleSlug: parsed.data.articleSlug,
      userId: gate.user.id,
      kind: parsed.data.kind,
      active: parsed.data.active,
    }),
  );
};
