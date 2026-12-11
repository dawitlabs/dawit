/** The fields of a comment that decide where it sits in a thread. */
export type ThreadComment = {
  id: string;
  parentId: string | null;
  createdAt: string;
  likes: number;
};

export type ThreadNode<T extends ThreadComment> = { comment: T; replies: ThreadNode<T>[] };

export type SortOrder = "top" | "newest";

type Compare = (a: ThreadComment, b: ThreadComment) => number;

const oldestFirst: Compare = (a, b) =>
  Date.parse(a.createdAt) - Date.parse(b.createdAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const TOP_LEVEL_ORDER: Record<SortOrder, Compare> = {
  top: (a, b) => b.likes - a.likes || oldestFirst(a, b),
  newest: (a, b) => oldestFirst(b, a),
};

/**
 * Nests a flat list of comments under their parents.
 *
 * `order` sorts the top level only; replies always read oldest first under
 * the comment they answer. A comment whose parent is not in the list, because
 * moderation hid it or its author deleted it, is shown at the top level
 * rather than dropped.
 */
export function buildThread<T extends ThreadComment>(
  comments: readonly T[],
  order: SortOrder,
): ThreadNode<T>[] {
  const nodes = new Map(
    comments.map((comment): [string, ThreadNode<T>] => [comment.id, { comment, replies: [] }]),
  );
  const roots: ThreadNode<T>[] = [];

  for (const node of nodes.values()) {
    const parent = node.comment.parentId ? nodes.get(node.comment.parentId) : undefined;
    (parent ? parent.replies : roots).push(node);
  }
  for (const node of nodes.values()) {
    node.replies.sort((a, b) => oldestFirst(a.comment, b.comment));
  }

  const compare = TOP_LEVEL_ORDER[order];
  return roots.toSorted((a, b) => compare(a.comment, b.comment));
}

/** Every reply under a comment, at any depth. */
export function countReplies(node: ThreadNode<ThreadComment>): number {
  return node.replies.reduce((total, reply) => total + 1 + countReplies(reply), 0);
}

/**
 * The first `limit` replies of a thread in reading order, and how many are
 * left out.
 *
 * Reading order is depth first, so the kept replies are always a prefix of
 * the thread as it reads top to bottom, and every kept reply keeps its parent.
 */
export function foldThread<T extends ThreadComment>(
  node: ThreadNode<T>,
  limit: number,
): { node: ThreadNode<T>; hidden: number } {
  let budget = limit;
  const prune = (current: ThreadNode<T>): ThreadNode<T> => ({
    comment: current.comment,
    replies: current.replies.flatMap((reply) => {
      if (budget <= 0) return [];
      budget -= 1;
      return [prune(reply)];
    }),
  });

  return { node: prune(node), hidden: Math.max(0, countReplies(node) - limit) };
}

/** The top-level comment a comment hangs under, by the same rule `buildThread` uses. */
export function rootOf(comments: readonly ThreadComment[], id: string): string {
  const byId = new Map(comments.map((comment) => [comment.id, comment]));
  let current = byId.get(id);
  while (current?.parentId && byId.has(current.parentId)) {
    current = byId.get(current.parentId);
  }
  return current?.id ?? id;
}
