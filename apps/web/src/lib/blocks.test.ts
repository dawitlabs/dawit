import { describe, expect, it } from "vitest";

import { BLOCKS, filterBlocks, mediaMarkup } from "./blocks";

/**
 * The caret offsets are counted by hand, which is the kind of thing that is
 * wrong by one and still looks right. Each case below states where the caret
 * should land in words, so an edit to the markup that forgets the offset
 * fails here rather than in the composer.
 */
const at = (id: string) => {
  const block = BLOCKS.find((candidate) => candidate.id === id);
  if (block === undefined) throw new Error(`no block ${id}`);
  if (!("insert" in block)) throw new Error(`${id} uploads rather than inserts`);
  const { text, caret } = block.insert();
  return { text, caret, before: text.slice(0, caret), after: text.slice(caret) };
};

describe("slash blocks", () => {
  it("puts the caret after the marker on a heading", () => {
    expect(at("h2").before).toBe("## ");
    expect(at("h2").after).toBe("");
  });

  it("puts the caret on the language of a code fence", () => {
    const code = at("code");
    expect(code.before).toBe("```");
    expect(code.after.startsWith("ts\n")).toBe(true);
  });

  it("puts the caret inside the brackets of a link", () => {
    expect(at("link").before).toBe("[");
    expect(at("link").after).toBe("](https://)");
  });

  it("asks for files instead of a URL for image, video and carousel", () => {
    for (const id of ["image", "video", "carousel"]) {
      const block = BLOCKS.find((candidate) => candidate.id === id);
      expect(block !== undefined && "pick" in block, id).toBe(true);
    }
  });

  it("keeps every caret inside its own text", () => {
    for (const block of BLOCKS) {
      if (!("insert" in block)) continue;
      const { text, caret } = block.insert();
      expect(caret, block.id).toBeGreaterThanOrEqual(0);
      expect(caret, block.id).toBeLessThanOrEqual(text.length);
    }
  });

  it("filters on keywords, not only the label", () => {
    expect(filterBlocks("gallery").map((block) => block.id)).toEqual(["carousel"]);
    expect(filterBlocks("snippet").map((block) => block.id)).toEqual(["code"]);
    expect(filterBlocks("").length).toBe(BLOCKS.length);
    expect(filterBlocks("zzz")).toEqual([]);
  });
});

const png = (n: number) => ({ url: `https://cdn.example/${n}.png`, type: "image/png" });
const mp4 = { url: "https://cdn.example/clip.mp4", type: "video/mp4" };

describe("mediaMarkup", () => {
  it("writes an image and a video one after the other, in order", () => {
    expect(mediaMarkup([png(1), mp4], { carousel: false })).toBe(
      '\n![](https://cdn.example/1.png)\n\n<video controls muted loop playsinline src="https://cdn.example/clip.mp4"></video>\n',
    );
  });

  it("wraps two or more images in the carousel figure, keeping their order", () => {
    const markup = mediaMarkup([png(1), png(2), png(3)], { carousel: true });
    expect(markup).toContain('<figure class="MediaScroller">');
    expect(markup.indexOf("1.png")).toBeLessThan(markup.indexOf("2.png"));
    expect(markup.indexOf("2.png")).toBeLessThan(markup.indexOf("3.png"));
  });

  it("does not make a carousel of one image, and keeps a video out of the figure", () => {
    expect(mediaMarkup([png(1)], { carousel: true })).not.toContain("MediaScroller");
    const mixed = mediaMarkup([png(1), png(2), mp4], { carousel: true });
    expect(mixed.indexOf("</figure>")).toBeLessThan(mixed.indexOf("<video"));
  });
});
