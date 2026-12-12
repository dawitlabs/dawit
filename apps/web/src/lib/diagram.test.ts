import { describe, expect, it } from "vitest";

import {
  diagramBlock,
  findDiagrams,
  parseDiagram,
  renderDiagram,
  withoutDiagrams,
  type Diagram,
} from "./diagram";

const frame: Diagram = {
  title: "The journey of a frame",
  steps: [
    { shape: "video", label: "Video", note: "One long stream." },
    { shape: "grid", label: "Segments", note: "" },
    { shape: "phone", label: "Player", note: "Asks for the next piece." },
  ],
};

const inside = (block: string): string => block.split("\n").slice(1, -1).join("\n");

describe("diagram source", () => {
  it("survives being written and read back", () => {
    expect(parseDiagram(inside(diagramBlock(frame)))).toEqual(frame);
  });

  it("keeps a field from ending itself or the block early", () => {
    const awkward: Diagram = {
      title: "a\nb",
      steps: [
        { shape: "box", label: "x | y", note: "one\n```\ntwo" },
        { shape: "box", label: "z", note: "" },
      ],
    };
    const block = diagramBlock(awkward);
    expect(block.match(/```/g)).toHaveLength(2);
    expect(findDiagrams(block)[0]?.diagram.steps[0]).toEqual({
      shape: "box",
      label: "x / y",
      note: "one two",
    });
  });

  it("falls back to a box for a shape it does not know", () => {
    expect(parseDiagram("rocket | Launch\nphone | Land")?.steps[0]?.shape).toBe("box");
  });

  it("refuses what is not a diagram", () => {
    expect(parseDiagram("")).toBeNull();
    expect(parseDiagram("video | Only one")).toBeNull();
    expect(parseDiagram("just some text\nand more")).toBeNull();
    expect(parseDiagram(Array(7).fill("box | Step").join("\n"))).toBeNull();
  });

  it("finds each diagram where it sits, and no other code block", () => {
    const body = `before\n\n${diagramBlock(frame)}\n\n\`\`\`ts\nconst a = 1;\n\`\`\`\n\n${diagramBlock(frame)}\nafter`;
    const found = findDiagrams(body);
    expect(found).toHaveLength(2);
    for (const { start, end } of found) expect(body.slice(start, end)).toBe(diagramBlock(frame));
    expect(withoutDiagrams(body)).toBe(
      `before\n\n${frame.title}\n\n\`\`\`ts\nconst a = 1;\n\`\`\`\n\n${frame.title}\nafter`,
    );
  });
});

describe("renderDiagram", () => {
  it("escapes the author's words", () => {
    const html = renderDiagram({
      title: '"><script>',
      steps: [
        { shape: "box", label: "<img onerror=x>", note: "a & b" },
        { shape: "box", label: "ok", note: "" },
      ],
    });
    expect(html).not.toMatch(/<script|<img/);
    expect(html).toContain("a &amp; b");
  });

  it("starts with one step chosen, and offers no choice when there is nothing to read", () => {
    expect(renderDiagram(frame).match(/ checked/g)).toHaveLength(1);
    const silent = { ...frame, steps: frame.steps.map((step) => ({ ...step, note: "" })) };
    expect(renderDiagram(silent)).not.toContain("<input");
  });
});
