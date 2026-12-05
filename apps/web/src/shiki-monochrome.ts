import { neutral } from "@blog/design-tokens";

/**
 * A grayscale Shiki theme. The monochrome identity rules out hue as a signal,
 * so syntax is distinguished by grey value and italics instead. Comments sit
 * at the muted step, which the token test verifies clears AA on each surface.
 */
type ThemeSetting = {
  scope: string[];
  settings: { foreground?: string; fontStyle?: string };
};

/** The shape Shiki's ThemeRegistrationRaw requires: mutable throughout. */
type MonochromeTheme = {
  name: string;
  type: "light" | "dark";
  colors: Record<string, string>;
  settings: ThemeSetting[];
};

function settings(strong: string, normal: string, soft: string, faint: string): ThemeSetting[] {
  return [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: faint, fontStyle: "italic" },
    },
    {
      scope: ["keyword", "storage.type", "storage.modifier", "keyword.control"],
      settings: { foreground: strong, fontStyle: "bold" },
    },
    { scope: ["string", "string.quoted", "constant.character"], settings: { foreground: normal } },
    { scope: ["constant.numeric", "constant.language"], settings: { foreground: normal } },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call"],
      settings: { foreground: strong },
    },
    {
      scope: ["entity.name.type", "entity.name.class", "support.type", "support.class"],
      settings: { foreground: strong, fontStyle: "italic" },
    },
    {
      scope: ["variable", "variable.other", "meta.definition.variable"],
      settings: { foreground: normal },
    },
    { scope: ["variable.parameter"], settings: { foreground: soft, fontStyle: "italic" } },
    { scope: ["punctuation", "meta.brace", "keyword.operator"], settings: { foreground: soft } },
    { scope: ["entity.name.tag"], settings: { foreground: strong, fontStyle: "bold" } },
    {
      scope: ["entity.other.attribute-name"],
      settings: { foreground: normal, fontStyle: "italic" },
    },
    { scope: ["markup.inserted"], settings: { foreground: strong } },
    { scope: ["markup.deleted"], settings: { foreground: faint, fontStyle: "italic" } },
  ];
}

export const monochromeLight: MonochromeTheme = {
  name: "monochrome-light",
  type: "light",
  colors: { "editor.background": neutral[0], "editor.foreground": neutral[900] },
  settings: settings(neutral[900], neutral[600], neutral[500], neutral[500]),
};

export const monochromeDark: MonochromeTheme = {
  name: "monochrome-dark",
  type: "dark",
  colors: { "editor.background": neutral[900], "editor.foreground": neutral[25] },
  settings: settings(neutral[25], neutral[400], neutral[450], neutral[450]),
};
