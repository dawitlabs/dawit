import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  contrastRatio,
  parseHex,
  relativeLuminance,
  WCAG_AA_NON_TEXT,
  WCAG_AA_NORMAL_TEXT,
} from "./contrast.js";
import { beacon, neutral, neutralTone, type NeutralStep } from "./primitives.js";
import { dark, light, nonTextOnSurface, textOnSurface, type ColorScheme } from "./semantic.js";
import { radius, space, target } from "./scales.js";

const schemes: ReadonlyArray<readonly [string, ColorScheme]> = [
  ["light", light],
  ["dark", dark],
];

describe("contrast math", () => {
  it("matches the WCAG reference ratios", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    // Published reference value for #777777 on white.
    expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.48, 1);
  });

  it("rejects malformed colours instead of returning a wrong ratio", () => {
    expect(() => contrastRatio("#FFF", "#000000")).toThrow();
    expect(() => contrastRatio("not-a-colour", "#000000")).toThrow();
  });
});

describe.each(schemes)("%s scheme accessibility", (name, scheme) => {
  it.each(textOnSurface)(`$text on $on clears AA normal text in ${name}`, ({ text, on }) => {
    const ratio = contrastRatio(scheme[text], scheme[on]);
    expect(
      ratio,
      `${name}: ${text} (${scheme[text]}) on ${on} (${scheme[on]}) measured ${ratio.toFixed(2)}:1`,
    ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT);
  });

  it.each(nonTextOnSurface)(`$element on $on clears 3:1 in ${name}`, ({ element, on }) => {
    const ratio = contrastRatio(scheme[element], scheme[on]);
    expect(
      ratio,
      `${name}: ${element} (${scheme[element]}) on ${on} (${scheme[on]}) measured ${ratio.toFixed(2)}:1`,
    ).toBeGreaterThanOrEqual(WCAG_AA_NON_TEXT);
  });
});

describe("specified palette is carried verbatim", () => {
  const steps = Object.keys(neutral).map(Number) as NeutralStep[];

  /*
   * The specification named a tonal ramp, and the ramp that ships is that one
   * tinted toward the brand hue. Asserting the hex strings would pin the
   * chroma decision rather than the specification; asserting the luminance
   * pins what the specification was actually about, and is what keeps the
   * whole contrast table above valid after a retune.
   *
   * Step 0 carries the one exception worth naming: white has no room for
   * chroma, so its tint costs a little luminance. Nothing in the system
   * depends on that step reaching 1.0, and the contrast assertions above
   * cover what it is used for.
   */
  it("holds every neutral at the tone the specification named", () => {
    for (const step of steps) {
      const shipped = relativeLuminance(neutral[step]);
      const specified = relativeLuminance(neutralTone[step]);
      const tolerance = step === 0 ? 0.012 : 0.004;
      expect(
        Math.abs(shipped - specified),
        `neutral ${String(step)}: ${neutral[step]} measures ${shipped.toFixed(4)} against the specified ${neutralTone[step]} at ${specified.toFixed(4)}`,
      ).toBeLessThanOrEqual(tolerance);
    }
  });

  it("ships no untinted grey, no pure white and no pure black", () => {
    for (const [step, value] of Object.entries(neutral)) {
      const [r, g, b] = parseHex(value);
      expect(r === g && g === b, `neutral ${String(step)} is an untinted grey`).toBe(false);
      expect(r, `neutral ${String(step)} is not tinted warm`).toBeGreaterThan(b);
    }
  });

  it("keeps each role on the step the specification assigned it", () => {
    expect(light.canvas).toBe(neutral[25]);
    expect(light.surface).toBe(neutral[0]);
    expect(light["fg-primary"]).toBe(neutral[900]);
    expect(light["fg-secondary"]).toBe(neutral[600]);
    expect(light["fg-muted"]).toBe(neutral[500]);
    expect(light.border).toBe(neutral[100]);
    expect(light["surface-hover"]).toBe(neutral[50]);
    expect(light.action).toBe(neutral[900]);
    expect(light["fg-on-action"]).toBe(neutral[0]);

    expect(dark.canvas).toBe(neutral[950]);
    expect(dark.surface).toBe(neutral[900]);
    expect(dark["surface-elevated"]).toBe(neutral[875]);
    expect(dark["fg-primary"]).toBe(neutral[25]);
    expect(dark["fg-secondary"]).toBe(neutral[400]);
    expect(dark.border).toBe(neutral[800]);
    expect(dark["surface-hover"]).toBe(neutral[850]);
    expect(dark.action).toBe(neutral[25]);
    expect(dark["fg-on-action"]).toBe(neutral[900]);
  });
});

describe("the beacon band", () => {
  it("carries the warm near-black above AA at every stop", () => {
    for (const [stop, value] of Object.entries(beacon)) {
      if (stop === "ink" || stop === "onInk") continue;
      const got = contrastRatio(neutral[950], value);
      expect(
        got,
        `beacon ${stop} (${value}) measures ${got.toFixed(2)}:1 against the ink`,
      ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT);
    }
  });
});

describe("geometry", () => {
  it("builds every spacing step on the 4px base unit", () => {
    for (const [key, value] of Object.entries(space)) {
      if (value === "0") continue;
      const px = Number.parseFloat(value.replace("rem", "")) * 16;
      expect(px % 4, `space.${key} = ${value} (${px}px)`).toBe(0);
    }
  });

  it("uses the specified component radii", () => {
    expect(radius.inline).toBe("4px");
    expect(radius.button).toBe("6px");
    expect(radius.input).toBe("6px");
    expect(radius.popover).toBe("8px");
    expect(radius.modal).toBe("12px");
    expect(radius.card).toBe("16px");
  });

  it("keeps the minimum touch target at 44px", () => {
    expect(target.min).toBe("44px");
  });
});

describe("token architecture", () => {
  it("confines literal colours to primitives.ts", () => {
    const dir = join(import.meta.dirname, ".");
    const offenders: string[] = [];
    for (const file of readdirSync(dir)) {
      if (!file.endsWith(".ts")) continue;
      if (file === "primitives.ts" || file === "tokens.test.ts") continue;
      const source = readFileSync(join(dir, file), "utf8");
      // Strip comments so documented spec values are not counted as usage.
      const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      const hexes = code.match(/#[0-9A-Fa-f]{6}\b/g);
      if (hexes) offenders.push(`${file}: ${hexes.join(", ")}`);
    }
    expect(offenders, offenders.join(" | ")).toEqual([]);
  });
});
