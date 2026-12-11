import { describe, expect, it } from "vitest";

import { ALLOWED, MAX_BYTES, storeMedia } from "./media";

const file = (type: string, bytes = 8) => new File([new Uint8Array(bytes)], "x", { type });

describe("note media", () => {
  it("refuses a type the note schema could not render", async () => {
    const result = await storeMedia(file("application/x-msdownload"));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("type");
  });

  it("refuses a file with no type at all", async () => {
    const result = await storeMedia(file(""));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("type");
  });

  it("refuses a file over the limit before it reaches storage", async () => {
    const result = await storeMedia(file("image/png", MAX_BYTES + 1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("size");
  });

  it("says so plainly when storage is not configured", async () => {
    const result = await storeMedia(file("image/png"));
    expect(result.ok).toBe(false);
    /* The suite runs without R2 credentials, which is the point here. */
    if (!result.ok) expect(result.reason).toBe("unconfigured");
  });

  it("allows only what the sanitizer will keep", () => {
    for (const type of ALLOWED.keys()) {
      expect(type.startsWith("image/") || type.startsWith("video/")).toBe(true);
    }
    expect(ALLOWED.has("image/svg+xml")).toBe(false);
  });
});
