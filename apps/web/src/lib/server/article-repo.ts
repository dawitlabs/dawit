import { createHash } from "node:crypto";

import { GITHUB_CONTENT_BRANCH, GITHUB_CONTENT_TOKEN } from "astro:env/server";

import { isIndexable, site } from "../../site";
import { readArticle, writeArticle, type ArticleFile } from "./article-file";

/**
 * Published articles, read from and written to the repository they live in.
 *
 * Publishing is one commit holding the article, its share card and the card's
 * entry in share-cards.json. The build refuses an article with no card, so
 * three separate commits would mean two failed builds on the way to one good
 * one, and a site that could be left between them.
 */

const REPO = "dawitlabs/dawit";
const LIVE_BRANCH = "main";
const BRANCH = GITHUB_CONTENT_BRANCH ?? LIVE_BRANCH;

const ROOT = "apps/web";
const CARDS = `${ROOT}/src/data/share-cards.json`;
const articlePath = (slug: string): string => `${ROOT}/src/content/articles/${slug}.md`;

/** A commit to the live branch is a deploy, so only the live site may make one. */
export const canPublish = Boolean(GITHUB_CONTENT_TOKEN) && (isIndexable || BRANCH !== LIVE_BRANCH);

export type PublishStatus =
  | "published"
  /** A new article at an address that is already in use. */
  | "taken"
  /** The file has changed since it was opened here. */
  | "changed"
  /** Someone else committed at the same moment, twice. */
  | "busy"
  | "closed"
  /** GitHub does not accept the access key. */
  | "key";

class GitHubError extends Error {
  constructor(readonly status: number) {
    super(`GitHub answered ${status}`);
    this.name = "GitHubError";
  }
}

async function github<T>(
  path: string,
  body?: { method: "POST" | "PATCH"; json: object },
): Promise<T> {
  const response = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    method: body?.method ?? "GET",
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${GITHUB_CONTENT_TOKEN}`,
      "x-github-api-version": "2022-11-28",
      "user-agent": site.name,
    },
    signal: AbortSignal.timeout(20_000),
    ...(body ? { body: JSON.stringify(body.json) } : {}),
  });
  if (!response.ok) throw new GitHubError(response.status);
  return (await response.json()) as T;
}

type RepoFile = { sha: string; text: string };

async function readFile(path: string, at: string): Promise<RepoFile | null> {
  try {
    const file = await github<{ sha: string; content: string }>(`contents/${path}?ref=${at}`);
    return { sha: file.sha, text: Buffer.from(file.content, "base64").toString("utf8") };
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return null;
    throw error;
  }
}

/*
 * Files are read at a commit, never at the branch's name: GitHub answers for a
 * branch from a cache that can be a minute old, which would open the version
 * before the one just published.
 */
async function headCommit(): Promise<string> {
  const head = await github<{ object: { sha: string } }>(`git/ref/heads/${BRANCH}`);
  return head.object.sha;
}

/** The article as it is in the repository now, which can be newer than the running site. */
export async function openArticle(
  slug: string,
): Promise<{ article: ArticleFile; version: string } | null> {
  const file = await readFile(articlePath(slug), await headCommit());
  return file ? { article: readArticle(file.text), version: file.sha } : null;
}

type Publication = {
  slug: string;
  article: ArticleFile;
  /** The share card, a PNG. */
  card: Buffer;
  /** The file this replaces, as it was when it was opened. Null for a new article. */
  version: string | null;
};

async function commit({ slug, article, card, version }: Publication): Promise<PublishStatus> {
  const parent = await headCommit();

  const [current, cards, base, blob] = await Promise.all([
    readFile(articlePath(slug), parent),
    readFile(CARDS, parent),
    github<{ tree: { sha: string } }>(`git/commits/${parent}`),
    github<{ sha: string }>("git/blobs", {
      method: "POST",
      json: { content: card.toString("base64"), encoding: "base64" },
    }),
  ]);
  if (version === null && current) return "taken";
  if (version !== null && current?.sha !== version) return "changed";

  const image = `/og/${slug}.png`;
  const versions = {
    ...(JSON.parse(cards?.text ?? "{}") as Record<string, string>),
    [image]: createHash("sha256").update(card).digest("hex").slice(0, 8),
  };

  const file = { mode: "100644", type: "blob" };
  const tree = await github<{ sha: string }>("git/trees", {
    method: "POST",
    json: {
      base_tree: base.tree.sha,
      tree: [
        { ...file, path: articlePath(slug), content: writeArticle(article) },
        { ...file, path: CARDS, content: `${JSON.stringify(versions, null, 2)}\n` },
        { ...file, path: `${ROOT}/public${image}`, sha: blob.sha },
      ],
    },
  });
  const made = await github<{ sha: string }>("git/commits", {
    method: "POST",
    json: {
      message: `docs(content): ${version === null ? "publish" : "update"} ${slug}`,
      tree: tree.sha,
      parents: [parent],
      author: { name: site.author.name, email: site.author.contact },
    },
  });
  /* Never forced: if the branch has moved on, this is refused rather than undoing what moved it. */
  await github(`git/refs/heads/${BRANCH}`, {
    method: "PATCH",
    json: { sha: made.sha, force: false },
  });
  return "published";
}

export async function publishArticle(publication: Publication): Promise<PublishStatus> {
  if (!canPublish) return "closed";
  try {
    return await commit(publication);
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
    if (error.status === 401 || error.status === 403) return "key";
    if (error.status !== 422) throw error;
  }
  /* The branch moved between reading it and writing to it. Once more, from where it is now. */
  try {
    return await commit(publication);
  } catch (error) {
    if (error instanceof GitHubError && error.status === 422) return "busy";
    throw error;
  }
}
