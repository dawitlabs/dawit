import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { findLooseCode, fixLooseCode } from "./loose-code";

const PASTED = `To serve the files locally, Python is enough:

python3 -m http.server 8000 --bind 127.0.0.1

ffmpeg -i input.mp4 \\
  -c:v libx264 \\
  output/index.m3u8

output/
├── index.m3u8
└── segment_000.ts

#EXTM3U
#EXTINF:4.0,
segment_000.ts

Resolution\tBitrate
360p\t600 Kbps

Go to the next page. Cat pictures are great.
git is a tool, and node is another.`;

describe("loose code", () => {
  it("finds commands, listings, playlists and tables, and leaves sentences alone", () => {
    expect(findLooseCode(PASTED).map(({ preview }) => preview)).toEqual([
      "python3 -m http.server 8000 --bind 127.0.0.1",
      "ffmpeg -i input.mp4 \\",
      "output/",
      "#EXTM3U",
      "Resolution\tBitrate",
    ]);
  });

  it("marks them without changing a character of the code", () => {
    const fixed = fixLooseCode(PASTED, findLooseCode(PASTED));
    expect(fixed).toContain("```bash\npython3 -m http.server 8000 --bind 127.0.0.1\n```");
    expect(fixed).toContain("```tree\noutput/\n├── index.m3u8\n└── segment_000.ts\n```");
    expect(fixed).toContain("| Resolution | Bitrate |\n| --- | --- |\n| 360p | 600 Kbps |");
    expect(findLooseCode(fixed)).toEqual([]);
  });

  it("has nothing to say about code that is already in a block", () => {
    expect(findLooseCode("```bash\ngit push --force\n```\n\n~~~\nnpm run x -- --y\n~~~")).toEqual(
      [],
    );
  });

  const DIRECTORY = new URL("../content/articles/", import.meta.url);
  it.each(readdirSync(DIRECTORY).filter((name) => name.endsWith(".md")))(
    "finds none in the published %s",
    (name) => {
      const body = readFileSync(new URL(name, DIRECTORY), "utf8").replace(
        /^---[\s\S]*?\n---\n/,
        "",
      );
      expect(findLooseCode(body)).toEqual([]);
    },
  );
});
