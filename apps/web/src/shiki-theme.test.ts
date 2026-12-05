import { describe, expect, it } from "vitest";

import { contrastRatio, WCAG_AA_NORMAL_TEXT } from "@blog/design-tokens";

import { syntaxDark, syntaxLight } from "./shiki-theme.js";

const themes = [
  ["light", syntaxLight],
  ["dark", syntaxDark],
] as const;

describe.each(themes)("%s syntax theme", (name, theme) => {
  const background = theme.colors["editor.background"];

  it("defines a background to measure against", () => {
    expect(background).toMatch(/^#[0-9A-F]{6}$/i);
  });

  const colours = theme.settings.flatMap((setting) =>
    setting.settings.foreground === undefined
      ? []
      : [{ scope: setting.scope[0] ?? "unknown", colour: setting.settings.foreground }],
  );

  it("colours every scope it declares", () => {
    expect(colours.length).toBe(theme.settings.length);
  });

  it.each(colours)(`$scope clears AA against the ${name} code background`, ({ scope, colour }) => {
    const ratio = contrastRatio(colour, background as string);
    expect(
      ratio,
      `${name}: ${scope} (${colour}) on ${background} measured ${ratio.toFixed(2)}:1`,
    ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT);
  });

  it("keeps punctuation and variables neutral so the block is not a rainbow", () => {
    const hued = new Set(
      colours
        .filter(
          ({ scope }) => scope === "keyword" || scope === "string" || scope === "constant.numeric",
        )
        .map(({ colour }) => colour),
    );
    const neutralScopes = colours.filter(
      ({ scope }) => scope === "punctuation" || scope === "variable",
    );
    expect(neutralScopes).toHaveLength(2);
    for (const { scope, colour } of neutralScopes) {
      expect(hued.has(colour), `${scope} should not reuse an accent hue`).toBe(false);
    }
  });
});
