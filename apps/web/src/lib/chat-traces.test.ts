import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { findChatTraces } from "./chat-traces";

const leftovers = (text: string): string[] =>
  findChatTraces(text)
    .filter(({ kind }) => kind === "leftover")
    .map((trace) => trace.text);

describe("chat leftovers", () => {
  it.each([
    "Certainly! Here is the article you asked for.",
    "Sure, here’s a shorter version.",
    "Here’s a polished version of your introduction:",
    "Would you like me to add a conclusion?",
    "I hope this helps!",
    "As an AI language model, I cannot browse.",
    "The sky is blue :contentReference[oaicite:3]{index=3}.",
    "The sky is blue【12†source】.",
    "See citeturn0search1 for more.",
    "[RFC](https://rfc-editor.org/rfc/rfc8216?utm_source=chatgpt.com)",
    "[Download](sandbox:/mnt/data/article.md)",
    "bash\nCopy code\nls",
    "Written by [Your Name] today.",
  ])("notices: %s", (text) => {
    expect(leftovers(text).length).toBeGreaterThan(0);
  });

  it.each([
    "Of course the server can fail, and sure, it does.",
    "Of course, the videos our phones record are smaller.",
    "Here’s how the numbers change at different average bitrates:",
    "Let me know what you think of sandboxes.",
    "- [ ] add tests\n- [x] your turn",
    "Read [your guide](https://example.com) and [add one][ref].",
    "An AI model is a program.",
    "```bash\nCertainly! utm_source=chatgpt.com\nCopy code\n```",
    "Use `[your-name]` as the key.",
  ])("leaves alone: %s", (text) => {
    expect(leftovers(text)).toEqual([]);
  });

  it("says where each one is, with code before it", () => {
    const text = "```\ncode\n```\n\nFine `code` here.\n\nCertainly! Here you go.";
    const [trace] = findChatTraces(text);
    expect(text.slice(trace?.start, trace?.end)).toBe("Certainly! Here you go.");
  });
});

describe("habits", () => {
  it("counts long dashes only once there are several, and not in code", () => {
    expect(findChatTraces("One — dash. `a — b — c — d`")).toEqual([]);
    expect(findChatTraces("a — b — c, d—e")[0]).toMatchObject({
      kind: "habit",
      what: "3 long dashes",
    });
  });

  it("lists what must go before what may stay", () => {
    const found = findChatTraces("Let us delve into it.\n\nI hope this helps!");
    expect(found.map(({ kind }) => kind)).toEqual(["leftover", "habit"]);
  });
});

describe("published articles", () => {
  const DIRECTORY = new URL("../content/articles/", import.meta.url);
  it.each(readdirSync(DIRECTORY).filter((name) => name.endsWith(".md")))(
    "%s has no leftovers",
    (name) => {
      expect(leftovers(readFileSync(new URL(name, DIRECTORY), "utf8"))).toEqual([]);
    },
  );
});
