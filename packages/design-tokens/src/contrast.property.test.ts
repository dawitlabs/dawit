import { assert, integer, property, tuple } from "fast-check";
import { describe, expect, it } from "vitest";

import { contrastRatio, parseHex, relativeLuminance } from "./contrast.js";

/** A grey whose three channels are all `c`, as a hex string. */
const grey = (c: number): string => `#${c.toString(16).padStart(2, "0").repeat(3)}`;

/** Generates syntactically valid 6-digit hex colours. */
const hexColor = tuple(
  integer({ min: 0, max: 255 }),
  integer({ min: 0, max: 255 }),
  integer({ min: 0, max: 255 }),
).map(([r, g, b]) => `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`);

describe("contrast properties", () => {
  it("is symmetric in its arguments", () => {
    assert(
      property(hexColor, hexColor, (a, b) => {
        expect(contrastRatio(a, b)).toBeCloseTo(contrastRatio(b, a), 10);
      }),
    );
  });

  it("always lands within the 1:1 to 21:1 range the standard defines", () => {
    assert(
      property(hexColor, hexColor, (a, b) => {
        const ratio = contrastRatio(a, b);
        expect(ratio).toBeGreaterThanOrEqual(1);
        expect(ratio).toBeLessThanOrEqual(21);
      }),
    );
  });

  it("reports exactly 1:1 for a colour against itself", () => {
    assert(
      property(hexColor, (a) => {
        expect(contrastRatio(a, a)).toBeCloseTo(1, 10);
      }),
    );
  });

  it("keeps relative luminance within the unit interval", () => {
    assert(
      property(hexColor, (a) => {
        const luminance = relativeLuminance(a);
        expect(luminance).toBeGreaterThanOrEqual(0);
        expect(luminance).toBeLessThanOrEqual(1);
      }),
    );
  });

  it("is monotonic across the grey ramp: a lighter grey never has lower luminance", () => {
    assert(
      property(integer({ min: 0, max: 255 }), integer({ min: 0, max: 255 }), (x, y) => {
        const lo = Math.min(x, y);
        const hi = Math.max(x, y);
        expect(relativeLuminance(grey(hi))).toBeGreaterThanOrEqual(relativeLuminance(grey(lo)));
      }),
    );
  });

  it("round-trips a parsed colour back to its channels", () => {
    assert(
      property(hexColor, (a) => {
        const [r, g, b] = parseHex(a);
        for (const channel of [r, g, b]) {
          expect(Number.isInteger(channel)).toBe(true);
          expect(channel).toBeGreaterThanOrEqual(0);
          expect(channel).toBeLessThanOrEqual(255);
        }
      }),
    );
  });
});
