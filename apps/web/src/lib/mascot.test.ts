import { describe, expect, it } from "vitest";

import { lookOffset } from "./mascot";

describe("lookOffset", () => {
  it("stays centred when the pointer is on the face", () => {
    expect(lookOffset(0, 0, 28)).toEqual([0, 0]);
  });

  it("reaches fully once the pointer is three mark-widths away", () => {
    expect(lookOffset(1000, 0, 28)).toEqual([13, 0]);
    const [, y] = lookOffset(0, -1000, 28);
    expect(y).toBe(-8);
  });

  it("eases in near the face", () => {
    const [x] = lookOffset(42, 0, 28);
    expect(x).toBeCloseTo(6.5);
  });
});
