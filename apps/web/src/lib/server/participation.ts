import { getCollection } from "astro:content";
import { eq } from "drizzle-orm";

import { getAuth } from "./auth";
import { getDatabase, isParticipationEnabled } from "./db";
import { user } from "./db/schema";
import { consumeQuota, type Quota } from "./rate-limit";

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
export type Viewer =
  | { state: "anonymous" }
  | { state: "signed-in"; user: Participant; signedInAt: Date };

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
    signedInAt: new Date(session.session.createdAt),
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
async function isPublishedArticle(slug: string): Promise<boolean> {
  publishedSlugs ??= new Set(
    (await getCollection("articles", ({ data }) => import.meta.env.DEV || !data.draft)).map(
      (article) => article.id,
    ),
  );
  return publishedSlugs.has(slug);
}

/**
 * Re-reads the account from the database on every write.
 *
 * The session is cached in a signed cookie for five minutes, which is the
 * right trade for a read: it keeps a page view off the database. It is the
 * wrong trade for a write, for two reasons. A reader who has just clicked the
 * confirmation link carries a cached session that still says unverified. And
 * a deleted account's cookie, on another device, still parses as a session
 * until it expires; the row it names does not exist any more, and nothing may
 * be written in its name.
 *
 * One primary-key lookup per write. Writes are rare next to reads.
 */
async function readAccount(userId: string): Promise<{ exists: boolean; verified: boolean }> {
  const db = getDatabase();
  if (!db) return { exists: false, verified: false };

  const [row] = await db
    .select({ emailVerified: user.emailVerified })
    .from(user)
    .where(eq(user.id, userId));

  return { exists: Boolean(row), verified: row?.emailVerified ?? false };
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
  options: { articleSlug?: string; quota?: Quota; requireVerified?: boolean },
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
  const account = await readAccount(viewer.user.id);

  if (!account.exists) {
    return {
      allowed: false,
      denial: {
        reason: "anonymous",
        status: 401,
        message: "That account no longer exists. Sign in again to take part.",
      },
    };
  }

  if (requireVerified && !account.verified) {
    return {
      allowed: false,
      denial: {
        reason: "unverified",
        status: 403,
        message: "Confirm your email address first. Check your inbox for the link.",
      },
    };
  }

  if (options.articleSlug !== undefined && !(await isPublishedArticle(options.articleSlug))) {
    return {
      allowed: false,
      denial: {
        reason: "unknown-article",
        status: 404,
        message: "That article does not exist.",
      },
    };
  }

  const db = getDatabase();
  if (options.quota && db) {
    const quota = await consumeQuota(db, options.quota, viewer.user.id);
    if (!quota.allowed) {
      return {
        allowed: false,
        denial: {
          reason: "rate-limited",
          status: 429,
          message: "That is a lot in a short time. Give it a few minutes.",
          retryAfterSeconds: quota.retryAfterSeconds,
        },
      };
    }
  }

  return { allowed: true, user: viewer.user };
}
