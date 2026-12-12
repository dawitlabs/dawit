import { describe, expect, it } from "vitest";

import { UNSUBSCRIBE_PLACEHOLDER, articleEmail, findSend } from "./article-email";

const email = {
  title: 'Vite 8 & the "fast" <build>',
  description: "What changed.",
  url: "https://dawit.dev/writing/vite-8/",
  siteName: "dawit.dev",
  unsubscribeUrl: UNSUBSCRIBE_PLACEHOLDER,
};

describe("articleEmail", () => {
  it("escapes the article's own words in the HTML and leaves the text part alone", () => {
    const { html, text } = articleEmail(email);
    expect(html).toContain("Vite 8 &amp; the &quot;fast&quot; &lt;build&gt;");
    expect(html).not.toContain("<build>");
    expect(text).toContain(email.title);
  });

  it("gives every reader the article and a way out, in both parts", () => {
    const { html, text } = articleEmail(email);
    for (const part of [html, text]) {
      expect(part).toContain(email.url);
      expect(part).toContain(UNSUBSCRIBE_PLACEHOLDER);
    }
  });
});

describe("findSend", () => {
  const sent = {
    name: "article:vite-8",
    status: "sent",
    segment_id: "list",
    audience_id: null,
    created_at: "2026-12-12T10:00:00Z",
    sent_at: "2026-12-12T10:01:00Z",
  };
  const target = { slug: "vite-8", segmentId: "list" };

  it("finds an article that went out, or is on its way", () => {
    expect(findSend([sent], target)).toBe("2026-12-12T10:01:00Z");
    expect(findSend([{ ...sent, status: "queued", sent_at: null }], target)).toBe(sent.created_at);
    expect(findSend([{ ...sent, segment_id: null, audience_id: "list" }], target)).not.toBeNull();
  });

  it("ignores a draft, another article and another list", () => {
    expect(findSend([{ ...sent, status: "draft" }], target)).toBeNull();
    expect(findSend([{ ...sent, name: "article:vite-80" }], target)).toBeNull();
    expect(findSend([{ ...sent, segment_id: "other" }], target)).toBeNull();
  });
});
