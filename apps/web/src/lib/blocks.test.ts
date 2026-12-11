import { describe, expect, it } from "vitest";

import { BLOCKS, filterBlocks } from "./blocks";

/**
 * The caret offsets are counted by hand, which is the kind of thing that is
 * wrong by one and still looks right. Each case below states where the caret
 * should land in words, so an edit to the markup that forgets the offset
 * fails here rather than in the composer.
 */
const at = (id: string) => {
  const block = BLOCKS.find((candidate) => candidate.id === id);
  if (block === undefined) throw new Error(`no block ${id}`);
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

  it("puts the caret inside the brackets of an image", () => {
    expect(at("image").before).toBe("![");
    expect(at("image").after).toBe("](https://)");
  });

  it('puts the caret right after src=" on a video', () => {
    expect(at("video").before.endsWith('src="')).toBe(true);
    expect(at("video").after.startsWith("https://")).toBe(true);
  });

  it("puts the caret on the first image's source in a carousel", () => {
    const carousel = at("carousel");
    expect(carousel.before.endsWith('src="')).toBe(true);
    expect(carousel.after.startsWith("https://")).toBe(true);
    /* The second image must still be there, untouched, after the caret. */
    expect(carousel.after.match(/<img/g)?.length).toBe(1);
  });

  it("keeps every caret inside its own text", () => {
    for (const block of BLOCKS) {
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
