import { describe, expect, it } from "vitest";

import { nearest, wrapIndex } from "./slides";

describe("slides", () => {
  it("goes round at either end", () => {
    expect(wrapIndex(-1, 4)).toBe(3);
    expect(wrapIndex(4, 4)).toBe(0);
    expect(wrapIndex(2, 4)).toBe(2);
  });

  it("finds the slide in the middle", () => {
    expect(nearest(500, [500, 1400, 2300])).toBe(0);
    expect(nearest(500, [-1300, 450, 1350])).toBe(1);
    expect(nearest(500, [-2200, -1300, -380])).toBe(2);
  });
});
