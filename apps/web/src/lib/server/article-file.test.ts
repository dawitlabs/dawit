import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { articleSlug, ARTICLE_SLUG } from "../article-schema";
import { readArticle, writeArticle } from "./article-file";

const DIRECTORY = new URL("../../content/articles/", import.meta.url);
const files = readdirSync(DIRECTORY).filter((name) => name.endsWith(".md"));

describe("article files", () => {
  it.each(files)("reads %s and writes back the same article", (name) => {
    const article = readArticle(readFileSync(new URL(name, DIRECTORY), "utf8"));
    expect(readArticle(writeArticle(article))).toEqual(article);
  });

  it("keeps awkward words intact", () => {
    const article = {
      frontmatter: {
        title: 'A "quoted": title # with --- marks',
        description: "Line one\nline two \\ end",
        publishedAt: new Date("2026-12-12T10:00:00Z"),
        category: "Notes: misc",
        tags: ["c#", "a, b"],
        draft: false,
        featured: false,
      },
      body: "# Not frontmatter\n\n---\n\ntitle: still the body",
    };
    expect(readArticle(writeArticle(article))).toEqual(article);
  });

  it("refuses a file the build would refuse", () => {
    expect(() => readArticle('---\ntitle: ""\n---\nbody')).toThrow();
  });
});

describe("articleSlug", () => {
  it("makes an address out of a title", () => {
    expect(articleSlug("Why this repo doesn’t use Café: part 2!")).toBe(
      "why-this-repo-doesnt-use-cafe-part-2",
    );
    expect(articleSlug("x".repeat(79) + " yes")).toMatch(ARTICLE_SLUG);
    expect(articleSlug("!!!")).toBe("");
  });
});
