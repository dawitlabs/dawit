import { describe, expect, it } from "vitest";

import { isCrossOriginWrite, MAX_BODY_BYTES, readCappedText, readJsonBody } from "./http";

const SITE = "https://dawit.dev";

const request = (method: string, headers: Record<string, string> = {}, body?: BodyInit) =>
  new Request(`${SITE}/api/comments`, { method, headers, body, duplex: "half" } as RequestInit);

describe("isCrossOriginWrite", () => {
  it("refuses a POST from another origin", () => {
    expect(isCrossOriginWrite(request("POST", { origin: "https://evil.example" }), SITE)).toBe(
      true,
    );
  });

  it("refuses an opaque origin", () => {
    expect(isCrossOriginWrite(request("DELETE", { origin: "null" }), SITE)).toBe(true);
  });

  it("refuses a cross-site fetch that sent no Origin", () => {
    expect(isCrossOriginWrite(request("POST", { "sec-fetch-site": "cross-site" }), SITE)).toBe(
      true,
    );
  });

  it("allows same-origin writes and every read", () => {
    expect(isCrossOriginWrite(request("POST", { origin: SITE }), SITE)).toBe(false);
    expect(isCrossOriginWrite(request("POST", { "sec-fetch-site": "same-origin" }), SITE)).toBe(
      false,
    );
    expect(isCrossOriginWrite(request("GET", { origin: "https://evil.example" }), SITE)).toBe(
      false,
    );
  });

  it("treats a lookalike origin as foreign", () => {
    expect(
      isCrossOriginWrite(request("POST", { origin: "https://dawit.dev.evil.example" }), SITE),
    ).toBe(true);
  });
});

describe("request bodies", () => {
  it("refuses a declared length over the cap without reading", async () => {
    const result = await readCappedText(
      request("POST", { "content-length": String(MAX_BODY_BYTES + 1) }, "x"),
    );
    expect(result).toEqual({ ok: false, reason: "too-large" });
  });

  it("refuses an undeclared (streamed) body once it passes the cap", async () => {
    const chunk = new Uint8Array(8 * 1024).fill(97);
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent += 1;
        if (sent > 10) controller.close();
        else controller.enqueue(chunk);
      },
    });
    const result = await readCappedText(request("POST", {}, stream));
    expect(result).toEqual({ ok: false, reason: "too-large" });
    expect(sent, "the stream is abandoned at the cap, not drained").toBeLessThan(10);
  });

  it("parses JSON and reports malformed JSON as such", async () => {
    expect(await readJsonBody(request("POST", {}, '{"a":1}'))).toEqual({
      ok: true,
      value: { a: 1 },
    });
    expect(await readJsonBody(request("POST", {}, "{not json"))).toEqual({
      ok: false,
      reason: "malformed",
    });
  });
});
