import type { AccentHue } from "@blog/design-tokens";

/**
 * Each writing category keeps one hue across the whole site, so the colour is
 * a recognisable mark for a subject rather than decoration. Colour never
 * carries the meaning alone: every place a hue appears, the category name is
 * written next to it.
 *
 * Categories are added here deliberately. An unmapped category falls back to
 * the neutral foreground rather than being assigned a colour automatically,
 * which keeps the palette a decision instead of a hash of a string.
 */
const CATEGORY_HUE: Readonly<Record<string, AccentHue>> = {
  "Build infrastructure": "blue",
  Tooling: "cyan",
  "Design systems": "amber",
};

function categoryHue(category: string): AccentHue | null {
  return CATEGORY_HUE[category] ?? null;
}

export function categoryColor(category: string): string {
  const hue = categoryHue(category);
  return hue === null ? "var(--color-fg-muted)" : `var(--color-accent-${hue})`;
}

export function categoryGraphicColor(category: string): string {
  const hue = categoryHue(category);
  return hue === null ? "var(--color-border-strong)" : `var(--color-accent-${hue}-graphic)`;
}
