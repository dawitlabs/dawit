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
/**
 * Colour is the only axis a scope may use, and the type is what enforces it.
 *
 * Seven scopes asked for bold or italic, and Geist Mono ships one weight and
 * no italic at all, so every one of them was the browser faking the face: the
 * 400 outlines doubled a hair apart, and the roman sheared a few degrees.
 * Neither reads as broken, which is why it survived three rounds. With
 * `font-synthesis: none` on the root those requests would now draw nothing at
 * all, so they are gone, and `fontStyle` is gone from the type with them: a
 * theme cannot ask for a face this project has not loaded.
 */
type ThemeSetting = {
  scope: string[];
  settings: { foreground?: string };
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
      settings: { foreground: p.soft },
    },
    {
      scope: ["keyword", "storage.type", "storage.modifier", "keyword.control"],
      settings: { foreground: p.structure },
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
      settings: { foreground: p.call },
    },
    {
      scope: ["variable", "variable.other", "meta.definition.variable"],
      settings: { foreground: p.normal },
    },
    { scope: ["variable.parameter"], settings: { foreground: p.normal } },
    { scope: ["punctuation", "meta.brace", "keyword.operator"], settings: { foreground: p.soft } },
    { scope: ["entity.name.tag"], settings: { foreground: p.structure } },
    {
      scope: ["entity.other.attribute-name"],
      settings: { foreground: p.call },
    },
    { scope: ["markup.inserted"], settings: { foreground: p.data } },
    { scope: ["markup.deleted"], settings: { foreground: p.magnitude } },
  ];
}

export const syntaxLight: SyntaxTheme = {
  name: "syntax-light",
  type: "light",
  // The code plate: tinted stock, a step darker than the page (B refined).
  colors: { "editor.background": neutral[50], "editor.foreground": neutral[900] },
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
  colors: { "editor.background": neutral[850], "editor.foreground": neutral[25] },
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
