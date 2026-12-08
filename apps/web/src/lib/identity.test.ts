import { describe, expect, it } from "vitest";

import { MAX_NAME_GRAPHEMES, normalizeDisplayName, safeAvatarUrl } from "./identity";

describe("safeAvatarUrl", () => {
  it("keeps the two provider CDNs over HTTPS", () => {
    expect(safeAvatarUrl("https://avatars.githubusercontent.com/u/1?v=4")).toBe(
      "https://avatars.githubusercontent.com/u/1?v=4",
    );
    expect(safeAvatarUrl("https://lh3.googleusercontent.com/a/abc=s96-c")).toBe(
      "https://lh3.googleusercontent.com/a/abc=s96-c",
    );
  });

  it.each([
    ["a foreign host", "https://tracker.example/pixel.gif"],
    ["plain HTTP", "http://avatars.githubusercontent.com/u/1"],
    ["a lookalike suffix", "https://avatars.githubusercontent.com.evil.example/u/1"],
    ["a sibling Google host anyone can upload to", "https://drive.googleusercontent.com/x"],
    ["credentials in the URL", "https://user:pass@avatars.githubusercontent.com/u/1"],
    ["a non-default port", "https://avatars.githubusercontent.com:8443/u/1"],
    ["a data URI", "data:image/svg+xml,<svg onload=alert(1)>"],
    ["javascript:", "javascript:alert(1)"],
    ["not a URL", "not a url"],
    ["an overlong URL", `https://avatars.githubusercontent.com/${"a".repeat(3000)}`],
  ])("drops %s", (_label, value) => {
    expect(safeAvatarUrl(value)).toBeNull();
  });

  it("drops non-strings", () => {
    expect(safeAvatarUrl(null)).toBeNull();
    expect(safeAvatarUrl(42)).toBeNull();
  });
});

describe("normalizeDisplayName", () => {
  it.each([
    ["Amharic", "ዳዊት ወርቁ"],
    ["Devanagari", "अनुष्का शर्मा"],
    ["Persian with ZWNJ", "می‌خواهم"],
    ["Chinese", "王小明"],
    ["an emoji ZWJ sequence", "Ada 👩‍💻"],
    ["an apostrophe and hyphen", "Siobhán O'Neill-Ní"],
  ])("keeps a legitimate %s name intact", (_label, name) => {
    expect(normalizeDisplayName(name)).toBe(name.normalize("NFC"));
  });

  it("removes bidi overrides that reverse what a reader sees", () => {
    expect(normalizeDisplayName("admin‮gnp.exe")).toBe("admingnp.exe");
  });

  it("collapses whitespace and control characters", () => {
    expect(normalizeDisplayName("  Ada\n\tLovelace\u0000 ")).toBe("Ada Lovelace");
  });

  it("caps at a grapheme count without splitting a character", () => {
    const long = "👩‍💻".repeat(MAX_NAME_GRAPHEMES + 10);
    const result = normalizeDisplayName(long) ?? "";
    expect([...new Intl.Segmenter().segment(result)]).toHaveLength(MAX_NAME_GRAPHEMES);
    expect(result.endsWith("👩‍💻")).toBe(true);
  });

  it("returns null when nothing printable is left", () => {
    expect(normalizeDisplayName("‮​  ")).toBeNull();
    expect(normalizeDisplayName(undefined)).toBeNull();
  });
});
