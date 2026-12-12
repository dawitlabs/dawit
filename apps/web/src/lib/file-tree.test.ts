import { describe, expect, it } from "vitest";

import { parseFileTree, type Entry } from "./file-tree";

const outline = (entries: Entry[], depth = 0): string =>
  entries
    .map(
      ({ name, isFolder, children }) =>
        `${"  ".repeat(depth)}${name}${isFolder ? " (folder)" : ""}\n${outline(children, depth + 1)}`,
    )
    .join("");

const EXPECTED =
  "video/ (folder)\n  master.m3u8\n  360p/ (folder)\n    index.m3u8\n    segment_000.ts\n  1080p/ (folder)\n    index.m3u8\n";

describe("parseFileTree", () => {
  it("reads what `tree` prints", () => {
    const source = `video/
├── master.m3u8
├── 360p/
│   ├── index.m3u8
│   └── segment_000.ts
└── 1080p/
    └── index.m3u8`;
    expect(outline(parseFileTree(source))).toBe(EXPECTED);
  });

  it("reads plain indentation the same way", () => {
    const source =
      "video/\n  master.m3u8\n  360p/\n    index.m3u8\n    segment_000.ts\n  1080p/\n    index.m3u8";
    expect(outline(parseFileTree(source))).toBe(EXPECTED);
  });

  it("keeps names that begin like a branch does, and reads a note after a name", () => {
    const [source, dot, env] = parseFileTree("src/  # the code\n.github/\n_headers");
    expect(source).toMatchObject({ name: "src/", note: "the code" });
    expect(dot?.name).toBe(".github/");
    expect(env?.name).toBe("_headers");
  });
});
