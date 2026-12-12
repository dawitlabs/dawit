import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { renderArticleBody, renderNoteBody } from "./lib/server/note-markup";

const NAMED: Record<string, string> = { lt: "<", gt: ">", quot: '"', amp: "&" };

const decode = (html: string): string =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&(?:#x([0-9a-f]+)|(lt|gt|quot|amp));/gi, (_all, hex?: string, name?: string) =>
      hex ? String.fromCodePoint(parseInt(hex, 16)) : (NAMED[name ?? ""] ?? ""),
    );

/** `<rect></rect>` and `<rect />` are the same drawing, written by two serializers. */
const closed = (html: string): string =>
  html.replace(/ \/>|><\/(?:polygon|polyline|rect|path)>/g, "/>");

const codeIn = (html: string): string[] =>
  [...html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map((match) => decode(match[1] ?? ""));

const fenced = (source: string, info = ""): string => `\`\`\`${info}\n${source}\n\`\`\``;

const AWKWARD: Record<string, string> = {
  flags: "python3 -m http.server 8000 --bind 127.0.0.1 -- x --- y",
  address: "ffplay http://127.0.0.1:8000/output/index.m3u8?a=1&b=2",
  quotes: `echo "it's" 'fine' ... \`date\` && exit`,
  continued: "ffmpeg -i in.mp4 \\\n  -c:v libx264 \\\n  'out/segment_%03d.ts'",
  indentation: "def a():\n    if b:\n\treturn 1\n\n\n    # after two blank lines",
  html: '<script>alert("&amp;")</script> <!-- kept -->',
  listing: "out/\n├── a.ts\n│   └── b c.ts\n└── d",
  comment: "const a = 1; // [!code --]\nconst b = 2; // [!code highlight]",
  money: "cost=$5; total=$$6$$; **not bold** _or this_",
  trailing: "two spaces at the end  \nnext",
};

const KINDS = { article: renderArticleBody, note: renderNoteBody };

describe.each(Object.entries(KINDS))("code in an %s", (_kind, render) => {
  it.each(Object.entries(AWKWARD))("comes out as it went in: %s", async (_name, source) => {
    for (const info of ["", "bash", "ts", 'ts title="a.ts" {1}']) {
      const html = await render(fenced(source, info));
      expect(codeIn(html)).toEqual([source]);
      expect(html.match(/<pre[\s\S]*<\/pre>/)?.[0]).not.toContain("<a ");
    }
  });

  it("leaves punctuation and prices in a sentence alone", async () => {
    const html = await render(`Run it with --bind, "quoted"... it costs $5 and $6.`);
    expect(decode(html)).toContain(`Run it with --bind, "quoted"... it costs $5 and $6.`);
  });
});

describe("the studio's preview", () => {
  it("is what an article and a note both publish", async () => {
    const source = [
      "## A heading",
      "| a | b |\n| :-- | --: |\n| 1 | 2 |",
      "- [x] done\n- [ ] not",
      "> [!WARNING]- Open me\n> Inside",
      "$$a^2$$ in a line",
      "$$\nb = c\n$$",
      fenced("src/\n  a.ts", "tree"),
      fenced("flowchart LR\n  A[One] --> B[Two]", "mermaid"),
      fenced("const a = 1;\nconst b = 2;", 'ts title="a.ts" {2}'),
      `${fenced("old()", "js compare")}\n\n${fenced("now()", "js compare")}`,
      '![A photo](https://cdn.test/a.png "A caption")',
    ].join("\n\n");
    const [article, note] = await Promise.all([renderArticleBody(source), renderNoteBody(source)]);
    expect(closed(note)).toBe(closed(article));
    for (const part of [
      'class="table-scroll"',
      'type="checkbox"',
      '<details class="callout" data-callout="warning"',
      "<math",
      'class="FileTree"',
      'class="Mermaid"',
      "a.ts</span>",
      "is-marked",
      'class="CodeCompare"',
      "<figcaption>A caption</figcaption>",
      'class="HeadingLink"',
    ]) {
      expect(article).toContain(part);
    }
  });
});

describe("what a drawing may bring with it", () => {
  it("asks nobody else for anything", async () => {
    const html = await renderArticleBody(fenced("flowchart LR\n  A --> B", "mermaid"));
    expect(html).not.toMatch(/<style|@import|googleapis/);
  });

  it("gives each of two diagrams its own arrowheads", async () => {
    const one = fenced("flowchart LR\n  A --> B", "mermaid");
    const ids = [...(await renderArticleBody(`${one}\n\n${one}`)).matchAll(/ id="([^"]+)"/g)];
    expect(new Set(ids.map((id) => id[1])).size).toBe(ids.length);
  });

  it("shows the source of one it cannot draw", async () => {
    expect(await renderArticleBody(fenced("not a diagram", "mermaid"))).toContain("not a diagram");
  });
});

describe("published articles", () => {
  const DIRECTORY = new URL("./content/articles/", import.meta.url);
  it.each(readdirSync(DIRECTORY).filter((name) => name.endsWith(".md")))(
    "%s shows its code exactly",
    async (name) => {
      const body = readFileSync(new URL(name, DIRECTORY), "utf8").replace(
        /^---[\s\S]*?\n---\n/,
        "",
      );
      const written = [...body.matchAll(/^```(\w*)[^\n]*\n([\s\S]*?)\n```$/gm)]
        .filter(([, language = ""]) => !["tree", "diagram", "mermaid"].includes(language))
        .map((match) => match[2]);
      expect(codeIn(await renderArticleBody(body))).toEqual(written);
    },
  );
});
