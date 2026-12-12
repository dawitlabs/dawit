/**
 * An article's reactions, likers and read count, asked for once.
 *
 * The heart at the top, the line of likers and the reaction bar all show
 * parts of the same answer and arrive at different times, so they share one
 * request. It is kept only briefly: the module outlives a page change, and a
 * count from minutes ago is not worth saving a request for.
 */

export type ReactionKind = "like" | "useful" | "disagree";

export type ReactionSummary = {
  counts: Record<ReactionKind, number>;
  mine: ReactionKind[];
  likers?: { name: string; image: string | null }[];
  likeTotal?: number;
  views?: number;
};

const FRESH_MS = 20_000;

let latest: { slug: string; at: number; answer: Promise<ReactionSummary> } | null = null;

async function request(slug: string): Promise<ReactionSummary> {
  const response = await fetch(`/api/reactions?article=${encodeURIComponent(slug)}`);
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as ReactionSummary;
}

export function loadReactions(slug: string): Promise<ReactionSummary> {
  if (latest?.slug === slug && Date.now() - latest.at < FRESH_MS) return latest.answer;

  const answer = request(slug);
  const entry = { slug, at: Date.now(), answer };
  latest = entry;
  /* A failed answer is not kept, so whoever asks next tries again. */
  answer.catch(() => {
    if (latest === entry) latest = null;
  });
  return answer;
}

/** Called after a reaction changes, so nobody is handed the count from before it. */
export function forgetReactions(): void {
  latest = null;
}
