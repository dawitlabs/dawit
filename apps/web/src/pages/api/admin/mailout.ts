import type { APIRoute } from "astro";
import { z } from "zod";

import {
  findArticle,
  sendTest,
  sendToReaders,
  type MailoutStatus,
} from "../../../lib/server/mailout";
import { getViewer } from "../../../lib/server/participation";
import { requireAdminApi } from "../../../lib/server/studio";

export const prerender = false;

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  });

const HTTP_STATUS: Record<MailoutStatus, number> = {
  sent: 200,
  already: 409,
  busy: 409,
  empty: 409,
  closed: 503,
  error: 502,
};

const mailoutBody = z.object({
  slug: z.string().min(1).max(200),
  to: z.enum(["me", "readers"]),
});

export const POST: APIRoute = async ({ request }) => {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const parsed = mailoutBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ status: "error" }, 400);

  const article = await findArticle(parsed.data.slug);
  if (!article) return json({ status: "error" }, 404);

  try {
    if (parsed.data.to === "readers") {
      const status = await sendToReaders(article);
      return json({ status }, HTTP_STATUS[status]);
    }

    const viewer = await getViewer(request);
    const isSent =
      viewer.state === "signed-in" ? await sendTest(article, viewer.user.email) : false;
    return json({ status: isSent ? "sent" : "error" }, isSent ? 200 : 502);
  } catch (error) {
    // eslint-disable-next-line no-console -- stdout is the only log sink a Vercel function has
    console.error(
      JSON.stringify({
        event: "mailout.failed",
        error: error instanceof Error ? error.name : "unknown",
      }),
    );
    return json({ status: "error" }, 502);
  }
};
