import { describe, expect, it } from "vitest";

import { renderNoteBody } from "./note-markup";

describe("note markup", () => {
  it("highlights a fenced code block", async () => {
    const html = await renderNoteBody("```ts\nconst answer = 42;\n```");
    expect(html).toContain("<pre");
    /* Shiki paints with spans; without them the block is one flat colour. */
    expect(html).toContain("<span");
    expect(html).toContain("--shiki-");
  });

  it("strips a style attribute that is not Shiki's", async () => {
    const html = await renderNoteBody(
      '<span style="position:fixed;inset:0;background:url(http://x/)">x</span>',
    );
    expect(html).not.toContain("position");
    expect(html).not.toContain("url(");
  });

  it("still refuses a script and an event handler", async () => {
    const html = await renderNoteBody('<script>alert(1)</script><a href="#" onclick="x()">a</a>');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onclick");
  });

  it("keeps a carousel, which the composer inserts", async () => {
    const html = await renderNoteBody(
      '<figure class="MediaScroller"><img src="https://e.test/a.png" alt="a" /></figure>',
    );
    expect(html).toContain("MediaScroller");
    expect(html).toContain("https://e.test/a.png");
  });

  it("refuses a javascript: source", async () => {
    const html = await renderNoteBody('<img src="javascript:alert(1)" alt="" />');
    expect(html).not.toContain("javascript:");
  });
});
