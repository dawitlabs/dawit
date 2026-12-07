import type { CollectionEntry } from "astro:content";

type Article = CollectionEntry<"articles">;
type CoverData = NonNullable<Article["data"]["cover"]>;

export type Callout = CoverData["callouts"][number];

export type Cover = {
  glyph: string;
  small?: string;
  ghost?: string;
  label: string;
  callouts: readonly Callout[];
  /** Width of the drawn object in ems of its own size, for the container fit. */
  ratio: number;
};

/*
 * Advance widths in em for Geist at weight 800 with the object's -0.06em
 * tracking, measured off the rendered covers. Digits are tabular, so one
 * width covers all ten. Overestimating is safe (a slightly smaller object);
 * underestimating clips, which is why the margin exists.
 */
const ADVANCE: Readonly<Record<string, number>> = { ".": 0.3, ",": 0.3, ":": 0.32, "/": 0.42, "-": 0.42 };
const DIGIT = 0.62;
const OTHER = 0.64;
const TRACK = -0.06;
const SMALL_SCALE = 0.42;
const GHOST_OFFSET = 0.42;
const MARGIN = 0.06;

function width(text: string): number {
  return [...text].reduce((sum, ch) => sum + (ADVANCE[ch] ?? (/\d/.test(ch) ? DIGIT : OTHER)) + TRACK, 0);
}

/**
 * The cover for a piece: its own key number when the frontmatter names one,
 * otherwise its ordinal. Every piece has a number, so every piece has a cover,
 * and nothing is invented for a piece that has no headline figure.
 */
export function coverFor(article: Article, ordinal: number): Cover {
  const data = article.data.cover;
  if (!data) {
    const glyph = String(ordinal).padStart(2, "0");
    return { glyph, label: `Piece number ${ordinal}`, callouts: [], ratio: width(glyph) + MARGIN };
  }
  const ratio =
    width(data.glyph) +
    (data.small ? width(data.small) * SMALL_SCALE : 0) +
    (data.ghost ? GHOST_OFFSET : 0) +
    MARGIN;
  return {
    glyph: data.glyph,
    ...(data.small ? { small: data.small } : {}),
    ...(data.ghost ? { ghost: data.ghost } : {}),
    label: data.label,
    callouts: data.callouts,
    ratio: Number(ratio.toFixed(3)),
  };
}
