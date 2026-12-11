import { describe, expect, it } from "vitest";

import { buildThread, foldThread, rootOf, type ThreadNode } from "./comment-tree";

type Row = { id: string; parentId: string | null; createdAt: string; likes: number };

const at = (minute: number): string => new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString();
const row = (id: string, minute: number, likes = 0, parentId: string | null = null): Row => ({
  id,
  parentId,
  createdAt: at(minute),
  likes,
});

/** The thread as nested ids, which is what a reader sees. */
const shape = (nodes: ThreadNode<Row>[]): unknown[] =>
  nodes.map((node) =>
    node.replies.length ? [node.comment.id, shape(node.replies)] : node.comment.id,
  );

describe("buildThread", () => {
  const comments = [
    row("old", 1, 2),
    row("liked", 2, 5),
    row("tie", 3, 2),
    row("new", 4, 0),
    row("late-reply", 9, 9, "old"),
    row("early-reply", 5, 0, "old"),
    row("nested", 6, 0, "early-reply"),
  ];

  it("puts the most liked first, ties oldest first, replies oldest first", () => {
    expect(shape(buildThread(comments, "top"))).toEqual([
      "liked",
      ["old", [["early-reply", ["nested"]], "late-reply"]],
      "tie",
      "new",
    ]);
  });

  it("sorts only the top level by newest", () => {
    expect(shape(buildThread(comments, "newest"))).toEqual([
      "new",
      "tie",
      "liked",
      ["old", [["early-reply", ["nested"]], "late-reply"]],
    ]);
  });

  it("shows a reply whose parent is gone at the top level", () => {
    const orphaned = [row("a", 1), row("orphan", 2, 0, "hidden-by-moderation")];
    expect(shape(buildThread(orphaned, "newest"))).toEqual(["orphan", "a"]);
  });
});

describe("foldThread", () => {
  const [root] = buildThread(
    [
      row("root", 1),
      row("r1", 2, 0, "root"),
      row("r1a", 3, 0, "r1"),
      row("r2", 4, 0, "root"),
      row("r2a", 5, 0, "r2"),
    ],
    "top",
  );

  it("keeps the first two replies in reading order and counts the rest", () => {
    if (!root) throw new Error("no thread");
    const folded = foldThread(root, 2);
    expect(shape([folded.node])).toEqual([["root", [["r1", ["r1a"]]]]]);
    expect(folded.hidden).toBe(2);
  });

  it("folds nothing when the thread is short enough or expanded", () => {
    if (!root) throw new Error("no thread");
    expect(foldThread(root, Number.POSITIVE_INFINITY).hidden).toBe(0);
    expect(shape([foldThread(root, 4).node])).toEqual([
      [
        "root",
        [
          ["r1", ["r1a"]],
          ["r2", ["r2a"]],
        ],
      ],
    ]);
  });
});

describe("rootOf", () => {
  it("walks up to the top-level comment, stopping where a parent is missing", () => {
    const comments = [row("root", 1), row("child", 2, 0, "root"), row("grandchild", 3, 0, "child")];
    expect(rootOf(comments, "grandchild")).toBe("root");
    expect(rootOf([row("orphan", 1, 0, "gone")], "orphan")).toBe("orphan");
  });
});
