/**
 * Figure data for the round 02B prototypes.
 *
 * Every number here is quoted from the article it belongs to, which in turn
 * quotes a command. Nothing is invented, rounded for looks, or added to make
 * a diagram balance. A figure that encodes no real measurement is worse than
 * no figure, which is the lesson that removed the radar ornament.
 */

type VersionDelta = {
  readonly kind: "version-delta";
  readonly caption: string;
  readonly axisLabel: string;
  /** Rolldown releases, oldest first, as the article names them. */
  readonly scale: readonly string[];
  readonly tracks: readonly {
    readonly name: string;
    readonly pins: string;
    /** Index into `scale`. */
    readonly at: number;
    readonly preferred: boolean;
  }[];
};

type SupportRange = {
  readonly kind: "support-range";
  readonly caption: string;
  readonly axisLabel: string;
  /** TypeScript major lines the axis covers. */
  readonly majors: readonly number[];
  readonly tools: readonly {
    readonly name: string;
    readonly version: string;
    readonly range: string;
    readonly from: number;
    readonly to: number;
  }[];
  readonly markers: readonly {
    readonly label: string;
    readonly at: number;
    readonly supported: boolean;
  }[];
};

type ContrastRatio = {
  readonly kind: "contrast-ratio";
  readonly caption: string;
  readonly axisLabel: string;
  readonly threshold: number;
  readonly max: number;
  readonly samples: readonly {
    readonly pair: string;
    readonly ratio: number;
    readonly passes: boolean;
  }[];
};

export type Figure = VersionDelta | SupportRange | ContrastRatio;

const FIGURES: Readonly<Record<string, Figure>> = {
  "vite-8-ships-rolldown": {
    kind: "version-delta",
    caption: "The opt-in path pins an older Rolldown than the default one.",
    axisLabel: "Rolldown release",
    scale: ["1.0.0-beta.53", "1.1", "1.2", "1.3.4"],
    tracks: [
      { name: "vite@8.4.1", pins: "rolldown ~1.3.4", at: 3, preferred: true },
      { name: "rolldown-vite@7.3.1", pins: "rolldown 1.0.0-beta.53", at: 0, preferred: false },
    ],
  },
  "typescript-6-not-7": {
    kind: "support-range",
    caption: "No checker in the toolchain declares support for a 7.x compiler.",
    axisLabel: "TypeScript major",
    majors: [5, 6, 7],
    tools: [
      { name: "@astrojs/svelte", version: "9.1.6", range: "^5.3.3 || ^6.0.0", from: 5.3, to: 7 },
      { name: "@astrojs/check", version: "0.9.12", range: "^5.0.0 || ^6.0.0", from: 5, to: 7 },
      { name: "svelte-check", version: "4.7.9", range: "^5.0.0 || ^6.0.0", from: 5, to: 7 },
    ],
    markers: [
      { label: "pinned 6.0.3", at: 6.03, supported: true },
      { label: "latest 7.0.2", at: 7.02, supported: false },
    ],
  },
  "contrast-as-a-build-gate": {
    kind: "contrast-ratio",
    caption: "Two greys from the specified palette fall under the AA threshold.",
    axisLabel: "Contrast ratio",
    threshold: 4.5,
    max: 7,
    samples: [
      { pair: "#737373 on #171717", ratio: 3.78, passes: false },
      { pair: "#737373 on #101010", ratio: 4.01, passes: false },
      { pair: "#8F8F8F on #171717", ratio: 5.54, passes: true },
      { pair: "#8F8F8F on #101010", ratio: 5.88, passes: true },
    ],
  },
};

export function figureFor(slug: string): Figure | null {
  return FIGURES[slug] ?? null;
}

/** The card artwork each article carries. */
export type Artwork = "layers" | "tile" | "swatches";

/**
 * Assigned per article rather than derived from a hash, so a new piece gets a
 * deliberate figure instead of an arbitrary one: stacked build layers for the
 * bundler piece, a typed tile for the TypeScript pin, and a row of greys for
 * the article about measuring contrast between them.
 */
const ARTWORK: Readonly<Record<string, Artwork>> = {
  "vite-8-ships-rolldown": "layers",
  "typescript-6-not-7": "tile",
  "contrast-as-a-build-gate": "swatches",
};

export function artworkFor(slug: string): Artwork {
  return ARTWORK[slug] ?? "layers";
}
