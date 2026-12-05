/**
 * Measured facts about this site, shown in the homepage colophon.
 *
 * Every number here came from a command, and `measuredAt` says when. The
 * source field names the tool so a reader can reproduce it. Nothing in this
 * file is an estimate; if a measurement is stale, the fix is to re-run the
 * tool and edit this file, not to round the number.
 */
export type Metric = {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
};

export const measuredAt = "2026-12-05";

/** Transferred bytes for one article page, by resource type. */
export const articleWeight = {
  total: 85_623,
  parts: [
    { label: "Fonts", bytes: 57_380 },
    { label: "Script", bytes: 17_130 },
    { label: "Document", bytes: 6_812 },
    { label: "Styles", bytes: 4_295 },
  ],
  source: "Chromium Resource Timing, tests/e2e/performance.spec.ts",
} as const;

export const metrics: readonly Metric[] = [
  {
    label: "JavaScript",
    value: "15.5 kB",
    detail: "compressed, against a 100 kB budget",
  },
  {
    label: "Font payload",
    value: "−52%",
    detail: "subsetted from 120 kB to 57 kB",
  },
  {
    label: "Accessibility",
    value: "0",
    detail: "axe-core violations, both themes",
  },
  {
    label: "Readable without JS",
    value: "Yes",
    detail: "asserted in the browser suite",
  },
];
