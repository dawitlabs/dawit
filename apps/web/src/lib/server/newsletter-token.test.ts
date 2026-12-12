import { describe, expect, it } from "vitest";

import {
  TOKEN_LIFETIME_MS,
  openToken,
  pseudonym,
  sealToken,
  subscriberEmail,
} from "./newsletter-token";

const secret = "a test secret that is long enough to be one";
const now = Date.UTC(2026, 11, 12);

describe("subscriberEmail", () => {
  it("accepts an address and normalises its case and spacing", () => {
    expect(subscriberEmail.parse("  Reader@Example.COM ")).toBe("reader@example.com");
  });

  it("refuses what is not an address", () => {
    for (const value of ["", "reader", "reader@", "@example.com", "a b@example.com", 42, null]) {
      expect(subscriberEmail.safeParse(value).success).toBe(false);
    }
  });

  it("refuses an address longer than any mailbox can be", () => {
    expect(subscriberEmail.safeParse(`${"a".repeat(250)}@example.com`).success).toBe(false);
  });
});

describe("confirmation token", () => {
  it("opens to the address it was sealed for", () => {
    const token = sealToken("reader@example.com", { secret, now });
    expect(openToken(token, { secret, now: now + 1000 })).toBe("reader@example.com");
  });

  it("does not carry the address in readable form", () => {
    const token = sealToken("reader@example.com", { secret, now });
    expect(Buffer.from(token, "base64url").toString("latin1")).not.toContain("reader");
  });

  it("expires after its lifetime", () => {
    const token = sealToken("reader@example.com", { secret, now });
    expect(openToken(token, { secret, now: now + TOKEN_LIFETIME_MS - 1 })).toBe(
      "reader@example.com",
    );
    expect(openToken(token, { secret, now: now + TOKEN_LIFETIME_MS })).toBeNull();
  });

  it("refuses a token sealed with another secret", () => {
    const token = sealToken("reader@example.com", { secret: "another secret entirely", now });
    expect(openToken(token, { secret, now })).toBeNull();
  });

  it("refuses a token with any byte changed", () => {
    const bytes = Buffer.from(sealToken("reader@example.com", { secret, now }), "base64url");
    for (const index of [0, 13, bytes.length - 1]) {
      const edited = Buffer.from(bytes);
      edited[index] = (edited[index] ?? 0) ^ 1;
      expect(openToken(edited.toString("base64url"), { secret, now })).toBeNull();
    }
  });

  it("refuses garbage", () => {
    for (const token of ["", "abc", "not a token at all", "A".repeat(80)]) {
      expect(openToken(token, { secret, now })).toBeNull();
    }
  });
});

describe("pseudonym", () => {
  it("is stable for one secret and differs between secrets and values", () => {
    expect(pseudonym(secret, "reader@example.com")).toBe(pseudonym(secret, "reader@example.com"));
    expect(pseudonym(secret, "reader@example.com")).not.toBe(
      pseudonym(secret, "other@example.com"),
    );
    expect(pseudonym("another secret", "reader@example.com")).not.toBe(
      pseudonym(secret, "reader@example.com"),
    );
  });
});
