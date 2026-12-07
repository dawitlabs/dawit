import type { CollectionEntry } from "astro:content";

type Article = CollectionEntry<"articles">;
type CoverData = NonNullable<Article["data"]["cover"]>;

type Callout = CoverData["callouts"][number];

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
 * Advance widths in em, measured in the browser on 2026-12-07 off Geist at
 * weight 800 with the object's -0.06em tracking and tabular figures (the
 * tracking is already in these numbers). Overestimating is safe, a slightly
 * smaller object; underestimating overruns the frame, which the first table,
 * estimated rather than measured, did by 0.03em a digit on the 404 page.
 */
const ADVANCE: Readonly<Record<string, number>> = {
  ".": 0.188,
  ",": 0.2,
  ":": 0.255,
  "/": 0.42,
  "-": 0.42,
};
const DIGIT = 0.588;
const OTHER = 0.64;
/** `small` is set at 0.42em with -0.02em tracking: a touch wider per character than scaling suggests. */
const SMALL_SCALE = 0.42;
const SMALL_TRACK_GAIN = 0.017;
/** The outlined ghost sits 42% of its own width to the right of the face. */
const GHOST_SHIFT = 0.42;
/** Room for the extrusion and the perspective turn. */
const MARGIN = 0.08;

function width(text: string): number {
  return [...text].reduce((sum, ch) => sum + (ADVANCE[ch] ?? (/\d/.test(ch) ? DIGIT : OTHER)), 0);
}

/**
 * The cover for an article: its own key number when the frontmatter names one,
 * otherwise its ordinal. Every article has a number, so every article has a
 * cover, and nothing is invented for one that has no headline figure.
 */
export function coverFor(article: Article, ordinal: number): Cover {
  const data = article.data.cover;
  if (!data) return glyphCover(String(ordinal).padStart(2, "0"), `Article number ${ordinal}`);
  const face =
    width(data.glyph) +
    (data.small ? width(data.small) * SMALL_SCALE + data.small.length * SMALL_TRACK_GAIN : 0);
  const ghost = data.ghost ? width(data.ghost) * (1 + GHOST_SHIFT) : 0;
  const ratio = Math.max(face, ghost) + MARGIN;
  return {
    glyph: data.glyph,
    ...(data.small ? { small: data.small } : {}),
    ...(data.ghost ? { ghost: data.ghost } : {}),
    label: data.label,
    callouts: data.callouts,
    ratio: Number(ratio.toFixed(3)),
  };
}

/** A cover with no callouts, for a page that is not an article. */
export function glyphCover(glyph: string, label: string): Cover {
  return { glyph, label, callouts: [], ratio: Number((width(glyph) + MARGIN).toFixed(3)) };
}
