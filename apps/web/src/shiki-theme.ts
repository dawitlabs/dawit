import { accent, neutral } from "@blog/design-tokens";

/**
 * Syntax theme. The interface around the code stays neutral; inside the block,
 * hue separates the four things worth separating at a glance: structure
 * (keywords), data (strings), magnitude (numbers), and the things being called
 * (functions and types).
 *
 * Everything else stays grey on purpose. Punctuation, operators and ordinary
 * variables are the bulk of any file, and colouring them is what turns a code
 * block into a rainbow. Comments stay muted rather than coloured, because they
 * should recede.
 *
 * Shiki resolves colours at build time, so these are literal values from the
 * accent palette rather than CSS variables. Every one is checked against the
 * code block's own background by the syntax contrast test.
 */
type ThemeSetting = {
  scope: string[];
  settings: { foreground?: string; fontStyle?: string };
};

/** The shape Shiki's ThemeRegistrationRaw requires: mutable throughout. */
type SyntaxTheme = {
  name: string;
  type: "light" | "dark";
  colors: Record<string, string>;
  settings: ThemeSetting[];
};

type Palette = {
  strong: string;
  normal: string;
  soft: string;
  structure: string;
  data: string;
  magnitude: string;
  call: string;
};

function settings(p: Palette): ThemeSetting[] {
  return [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: p.soft, fontStyle: "italic" },
    },
    {
      scope: ["keyword", "storage.type", "storage.modifier", "keyword.control"],
      settings: { foreground: p.structure, fontStyle: "bold" },
    },
    {
      scope: ["string", "string.quoted", "constant.character"],
      settings: { foreground: p.data },
    },
    {
      scope: ["constant.numeric", "constant.language"],
      settings: { foreground: p.magnitude },
    },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call"],
      settings: { foreground: p.call },
    },
    {
      scope: ["entity.name.type", "entity.name.class", "support.type", "support.class"],
      settings: { foreground: p.call, fontStyle: "italic" },
    },
    {
      scope: ["variable", "variable.other", "meta.definition.variable"],
      settings: { foreground: p.normal },
    },
    { scope: ["variable.parameter"], settings: { foreground: p.normal, fontStyle: "italic" } },
    { scope: ["punctuation", "meta.brace", "keyword.operator"], settings: { foreground: p.soft } },
    { scope: ["entity.name.tag"], settings: { foreground: p.structure, fontStyle: "bold" } },
    {
      scope: ["entity.other.attribute-name"],
      settings: { foreground: p.call, fontStyle: "italic" },
    },
    { scope: ["markup.inserted"], settings: { foreground: p.data } },
    { scope: ["markup.deleted"], settings: { foreground: p.magnitude, fontStyle: "italic" } },
  ];
}

export const syntaxLight: SyntaxTheme = {
  name: "syntax-light",
  type: "light",
  colors: { "editor.background": neutral[0], "editor.foreground": neutral[900] },
  settings: settings({
    strong: neutral[900],
    normal: neutral[800],
    soft: neutral[600],
    structure: accent.blueLight,
    data: accent.greenLight,
    magnitude: accent.amberLight,
    call: accent.cyanLight,
  }),
};

export const syntaxDark: SyntaxTheme = {
  name: "syntax-dark",
  type: "dark",
  colors: { "editor.background": neutral[900], "editor.foreground": neutral[25] },
  settings: settings({
    strong: neutral[25],
    normal: neutral[100],
    soft: neutral[400],
    structure: accent.blueDark,
    data: accent.greenDark,
    magnitude: accent.amberDark,
    call: accent.cyanDark,
  }),
};
