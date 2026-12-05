import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { contrastRatio, WCAG_AA_NON_TEXT, WCAG_AA_NORMAL_TEXT } from "./contrast.js";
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
  it("keeps the light values from the specification", () => {
    expect(light.canvas).toBe("#FAFAFA");
    expect(light.surface).toBe("#FFFFFF");
    expect(light["fg-primary"]).toBe("#171717");
    expect(light["fg-secondary"]).toBe("#525252");
    expect(light["fg-muted"]).toBe("#737373");
    expect(light.border).toBe("#E5E5E5");
    expect(light["surface-hover"]).toBe("#F5F5F5");
    expect(light.action).toBe("#171717");
    expect(light["fg-on-action"]).toBe("#FFFFFF");
  });

  it("keeps the dark values from the specification", () => {
    expect(dark.canvas).toBe("#101010");
    expect(dark.surface).toBe("#171717");
    expect(dark["surface-elevated"]).toBe("#202020");
    expect(dark["fg-primary"]).toBe("#FAFAFA");
    expect(dark["fg-secondary"]).toBe("#A3A3A3");
    expect(dark.border).toBe("#303030");
    expect(dark["surface-hover"]).toBe("#262626");
    expect(dark.action).toBe("#FAFAFA");
    expect(dark["fg-on-action"]).toBe("#171717");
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
