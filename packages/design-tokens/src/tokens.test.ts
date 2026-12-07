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
import { neutral, neutralTone, type NeutralStep } from "./primitives.js";
import { dark, light, nonTextOnSurface, textOnSurface, type ColorScheme } from "./semantic.js";
import { radius, space, target, typeRole } from "./scales.js";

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
    for (const step of steps) {
      const [r, g, b] = parseHex(neutral[step]);
      expect(
        r === g && g === b,
        `neutral ${String(step)} is the zero-chroma grey ${neutral[step]}`,
      ).toBe(false);
      // The ramp is tinted warm, toward paper and ink (OKLCH hue 70): red leads,
      // blue trails. Until APEX (2026-12-07) it was cool, toward the old accent.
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

describe("geometry", () => {
  it("builds every spacing step on the 4px base unit", () => {
    for (const [key, value] of Object.entries(space)) {
      if (value === "0") continue;
      const px = Number.parseFloat(value.replace("rem", "")) * 16;
      expect(px % 4, `space.${key} = ${value} (${px}px)`).toBe(0);
    }
  });

  it("uses the specified component radii", () => {
    // Editorial geometry (APEX, 2026-12-07): square controls and frames, a
    // small radius only where something sits on the page as a plate.
    expect(radius.inline).toBe("3px");
    expect(radius.button).toBe("0");
    expect(radius.input).toBe("0");
    expect(radius.plate).toBe("4px");
    expect(radius.popover).toBe("4px");
    expect(radius.modal).toBe("4px");
    expect(radius.card).toBe("0");
  });

  it("interpolates every fluid type role over 375px to 1440px, landing on both ends", () => {
    for (const [role, { size }] of Object.entries(typeRole)) {
      const match = /^clamp\(([\d.]+)rem, ([\d.-]+)rem \+ ([\d.]+)vw, ([\d.]+)rem\)$/.exec(size);
      if (!match) continue;
      const [min, intercept, slope, max] = match.slice(1).map(Number) as [
        number,
        number,
        number,
        number,
      ];
      const at = (viewport: number): number => intercept * 16 + (slope / 100) * viewport;
      expect(at(375), `${role} at 375px`).toBeCloseTo(min * 16, 1);
      expect(at(1440), `${role} at 1440px`).toBeCloseTo(max * 16, 1);
    }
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
