import { getCollection } from "astro:content";
import { and, count, eq, gte } from "drizzle-orm";

import { getAuth } from "./auth";
import { getDatabase, isParticipationEnabled } from "./db";
import { comment, user } from "./db/schema";

type Participant = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  emailVerified: boolean;
};

/**
 * Who is asking, as far as the server is concerned.
 *
 * Resolved from the session cookie on every request. Nothing here is ever
 * taken from a request body: a client that sends its own user id is sending a
 * claim about somebody else's identity.
 */
export type Viewer = { state: "anonymous" } | { state: "signed-in"; user: Participant };

/** Why a write was refused, in the terms the reader needs to hear it. */
type Denial =
  | { reason: "unconfigured"; status: 503; message: string }
  | { reason: "anonymous"; status: 401; message: string }
  | { reason: "unverified"; status: 403; message: string }
  | { reason: "rate-limited"; status: 429; message: string; retryAfterSeconds: number }
  | { reason: "not-owner"; status: 403; message: string }
  | { reason: "unknown-article"; status: 404; message: string };

export async function getViewer(request: Request): Promise<Viewer> {
  const auth = getAuth();
  if (!auth) return { state: "anonymous" };

  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return { state: "anonymous" };

  return {
    state: "signed-in",
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      image: session.user.image ?? null,
      emailVerified: session.user.emailVerified,
    },
  };
}

/*
 * Reading is not gated and has no code here on purpose.
 *
 * An article is prerendered HTML served from a CDN. There is no request for a
 * gate to inspect, no session to resolve and no database to be down. Writing
 * is the only thing that passes through this module, which is what makes
 * "anyone can read, only an account can take part" a property of how the site
 * is built rather than a rule something has to remember to apply.
 */

const WINDOW_SECONDS = 600;
const MAX_COMMENTS_PER_WINDOW = 5;

/**
 * Counts this author's recent comments.
 *
 * In Postgres rather than in memory: a serverless instance is not the unit a
 * limit can be kept in, since the next request is a different instance with a
 * different counter, and a limiter that resets when the platform scales is not
 * a limiter. Dragonfly is the eventual home for this, per the architecture; a
 * counting query is correct in the meantime and costs one index scan.
 */
async function isRateLimited(authorId: string): Promise<boolean> {
  const db = getDatabase();
  if (!db) return true;

  const since = new Date(Date.now() - WINDOW_SECONDS * 1000);
  const [row] = await db
    .select({ recent: count() })
    .from(comment)
    .where(and(eq(comment.authorId, authorId), gte(comment.createdAt, since)));

  return (row?.recent ?? 0) >= MAX_COMMENTS_PER_WINDOW;
}

let publishedSlugs: Set<string> | undefined;

/**
 * The slugs a comment may be attached to.
 *
 * `article_slug` has no foreign key, because an article is a Markdown file and
 * not a row, so nothing in the database can reject a comment on
 * `../../etc/passwd` or on a draft. This is that check. Drafts are excluded by
 * the same filter the static build uses, so a comment cannot be attached to an
 * article that has not been published and then appear the moment it is.
 */
export async function isPublishedArticle(slug: string): Promise<boolean> {
  publishedSlugs ??= new Set(
    (await getCollection("articles", ({ data }) => import.meta.env.DEV || !data.draft)).map(
      (article) => article.id,
    ),
  );
  return publishedSlugs.has(slug);
}

/**
 * Re-reads one flag from the database before refusing on it.
 *
 * The session is cached in the cookie for five minutes, which is the right
 * trade for a read: it keeps a page view off the database. It is the wrong
 * trade for a refusal. A reader who has just clicked the link in their email
 * carries a cached session that still says unverified, and without this they
 * are told to check an inbox they have already acted on, for up to five
 * minutes, with nothing to do but wait.
 *
 * Only the denial path pays for it, so the common case is unchanged.
 */
async function isVerifiedInDatabase(userId: string): Promise<boolean> {
  const db = getDatabase();
  if (!db) return false;

  const [row] = await db
    .select({ emailVerified: user.emailVerified })
    .from(user)
    .where(eq(user.id, userId));

  return row?.emailVerified ?? false;
}

export type WriteGate = { allowed: true; user: Participant } | { allowed: false; denial: Denial };

/**
 * The gate every write passes through.
 *
 * One function rather than a check per route: a route that forgets to call
 * this is the failure this shape is designed to make obvious, and a check
 * spread across four handlers is four places for them to disagree.
 */
export async function authorizeWrite(
  request: Request,
  options: { articleSlug: string; checkRateLimit?: boolean; requireVerified?: boolean },
): Promise<WriteGate> {
  if (!isParticipationEnabled) {
    return {
      allowed: false,
      denial: {
        reason: "unconfigured",
        status: 503,
        message: "Comments are not available on this deployment.",
      },
    };
  }

  const viewer = await getViewer(request);
  if (viewer.state === "anonymous") {
    return {
      allowed: false,
      denial: {
        reason: "anonymous",
        status: 401,
        message: "Sign in to take part. Reading needs no account.",
      },
    };
  }

  /*
   * Confirmation is required to publish, not to keep a private note.
   *
   * A comment and a reaction total are visible to other people, so an
   * unconfirmed address there is an unidentified voice in a public thread.
   * Saving an article and reaching its end are facts about one reader, shown
   * only to that reader, so demanding an inbox round trip first would gate a
   * private bookmark behind a public-speech check.
   */
  const requireVerified = options.requireVerified ?? true;

  if (
    requireVerified &&
    !viewer.user.emailVerified &&
    !(await isVerifiedInDatabase(viewer.user.id))
  ) {
    return {
      allowed: false,
      denial: {
        reason: "unverified",
        status: 403,
        message: "Confirm your email address first. Check your inbox for the link.",
      },
    };
  }

  if (!(await isPublishedArticle(options.articleSlug))) {
    return {
      allowed: false,
      denial: {
        reason: "unknown-article",
        status: 404,
        message: "That article does not exist.",
      },
    };
  }

  if (options.checkRateLimit && (await isRateLimited(viewer.user.id))) {
    return {
      allowed: false,
      denial: {
        reason: "rate-limited",
        status: 429,
        message: `That is ${MAX_COMMENTS_PER_WINDOW} comments in ten minutes. Give it a few minutes.`,
        retryAfterSeconds: WINDOW_SECONDS,
      },
    };
  }

  return { allowed: true, user: viewer.user };
}
