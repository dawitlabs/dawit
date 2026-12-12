import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { contrastRatio, WCAG_AA_NON_TEXT, WCAG_AA_NORMAL_TEXT } from "@blog/design-tokens";
import { describe, expect, it } from "vitest";

/**
 * The contrast gate for the timeline register's palette.
 *
 * ADR 0003 made contrast a build gate rather than a review step, and this is
 * that gate for the second palette. It parses `timeline-tokens.css` instead of
 * restating the values, so a colour cannot be changed in the stylesheet
 * without this test seeing it: a hand-copied table would pass while the
 * shipped palette failed, which is the exact failure the ADR exists to stop.
 *
 * Only pairs that occur are asserted, and two roles are deliberately out:
 *
 * `--surface-3`, the tag and card hairline, is excluded for the reason ADR
 * 0003 gives: a decorative border carries no meaning on its own, and gating
 * it at 3:1 forces a heavier line than the design wants.
 *
 * `--surface-4` is excluded because its only use is the oversized "❞" behind
 * a pull quote, which is set with `content: "❞" / ""` and so is announced as
 * nothing. It measures 1.69:1 on a light card, which is the watermark the
 * reference intends rather than a glyph anybody is asked to read. Give that
 * role a second, meaningful use and it belongs back in this list.
 */

const css = readFileSync(fileURLToPath(new URL("./timeline-tokens.css", import.meta.url)), "utf8");

/** Every `--name: value;` in the sheet, last declaration winning. */
function declarations(source: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const match of source.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    const [, name, value] = match;
    if (name === undefined || value === undefined) continue;
    found.set(name, value.trim());
  }
  return found;
}

/**
 * The dark roles are declared twice, once under `[data-theme="dark"]` and
 * once inside the `prefers-color-scheme` block. Both must agree, so each
 * scheme is parsed from its own block and the test asserts they match.
 */
function block(source: string, selector: string): string {
  const start = source.indexOf(selector);
  if (start === -1) throw new Error(`No block for ${selector} in timeline-tokens.css`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    else if (source[i] === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(open + 1, i);
    }
  }
  throw new Error(`Unterminated block for ${selector}`);
}

const primitives = declarations(block(css, ":root {"));
const lightRoles = declarations(block(css, '[data-theme="light"] {'));
const darkRoles = declarations(block(css, '[data-theme="dark"] {'));

/** Follows `var(--x)` down to the hex the browser would paint. */
function resolve(value: string, roles: Map<string, string>): string {
  let current = value.trim();
  for (let hops = 0; hops < 8; hops += 1) {
    if (current.startsWith("#")) return current;
    const reference = /^var\((--[a-z0-9-]+)\)$/i.exec(current);
    if (reference === null) break;
    const name = reference[1];
    if (name === undefined) break;
    const next = roles.get(name) ?? primitives.get(name);
    if (next === undefined) throw new Error(`Unresolved ${name}`);
    current = next.trim();
  }
  /* The gate's parser takes six digits only, so shorthand is expanded here. */
  const shorthand = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(current);
  if (shorthand !== null) {
    const [, r, g, b] = shorthand;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  if (!/^#[0-9a-f]{6}$/i.test(current)) {
    throw new Error(`Expected a 6-digit hex, resolved "${current}"`);
  }
  return current;
}

function role(name: string, roles: Map<string, string>): string {
  const value = roles.get(name);
  if (value === undefined) throw new Error(`Missing role ${name}`);
  return resolve(value, roles);
}

type Pair = {
  readonly label: string;
  readonly fg: string;
  readonly bg: string;
  readonly min: number;
};

function pairsFor(roles: Map<string, string>): Pair[] {
  const card = role("--surface-1", roles);
  const page = role("--surface-document", roles);
  const text1 = role("--text-1", roles);
  const text2 = role("--text-2", roles);
  const link = role("--link", roles);
  const visited = role("--link-visited", roles);
  const onDocument = role("--link-on-document", roles);
  const hover = role("--link-hover", roles);
  const selection = role("--selection", roles);
  const error = role("--error", roles);
  const glassAccent = resolve("var(--glass-accent)", roles);

  return [
    { label: "text-1 on a card", fg: text1, bg: card, min: WCAG_AA_NORMAL_TEXT },
    { label: "text-1 on the page", fg: text1, bg: page, min: WCAG_AA_NORMAL_TEXT },
    { label: "text-2 on a card", fg: text2, bg: card, min: WCAG_AA_NORMAL_TEXT },
    { label: "text-2 on the page", fg: text2, bg: page, min: WCAG_AA_NORMAL_TEXT },
    { label: "link in a card", fg: link, bg: card, min: WCAG_AA_NORMAL_TEXT },
    { label: "visited link in a card", fg: visited, bg: card, min: WCAG_AA_NORMAL_TEXT },
    { label: "link on the page", fg: onDocument, bg: page, min: WCAG_AA_NORMAL_TEXT },
    { label: "hovered link in a card", fg: hover, bg: card, min: WCAG_AA_NORMAL_TEXT },
    { label: "hovered link on the page", fg: hover, bg: page, min: WCAG_AA_NORMAL_TEXT },
    { label: "selected text", fg: text1, bg: selection, min: WCAG_AA_NORMAL_TEXT },
    { label: "error text on a card", fg: error, bg: card, min: WCAG_AA_NORMAL_TEXT },
    { label: "error text on the page", fg: error, bg: page, min: WCAG_AA_NORMAL_TEXT },
    { label: "glass focus ring on a card", fg: glassAccent, bg: card, min: WCAG_AA_NON_TEXT },
    { label: "glass focus ring on the page", fg: glassAccent, bg: page, min: WCAG_AA_NON_TEXT },
    {
      label: "white text on the glass accent",
      fg: "#ffffff",
      bg: glassAccent,
      min: WCAG_AA_NORMAL_TEXT,
    },
  ];
}

describe.each([
  ["light", lightRoles],
  ["dark", darkRoles],
])("%s theme", (_scheme, roles) => {
  it.each(pairsFor(roles))("$label meets $min:1", ({ fg, bg, min }) => {
    const ratio = contrastRatio(fg, bg);
    expect(
      ratio,
      `${fg} on ${bg} measures ${ratio.toFixed(2)}:1, needs ${min}:1`,
    ).toBeGreaterThanOrEqual(min);
  });
});

describe("the dark roles are declared once in effect", () => {
  /*
   * The attribute block and the media-query block are separate declarations of
   * the same scheme. If they drift, a reader who never touched the toggle gets
   * a different palette from one who did, and nothing else would catch it.
   */
  const media = declarations(block(css, ':root:not([data-theme="light"]) {'));

  it.each([
    "--surface-document",
    "--surface-1",
    "--surface-2",
    "--surface-3",
    "--surface-4",
    "--text-1",
    "--text-2",
    "--link",
    "--link-visited",
    "--link-on-document",
    "--link-hover",
    "--selection",
    "--error",
  ])("%s matches between the toggle and the system preference", (name) => {
    expect(media.get(name)).toBe(darkRoles.get(name));
  });
});
