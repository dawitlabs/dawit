/**
 * Material the round 02C homepage prototype renders inside its interface
 * illustrations.
 *
 * Every string here is quoted from the article it belongs to. Nothing is
 * paraphrased, shortened into a claim, or written for the homepage: the hero
 * shows an article's own opening and its own code block, the contents rail
 * shows its own section headings, and each writing card shows a different
 * excerpt from the same article so the two sections do not repeat themselves.
 *
 * `accent` and `accentGraphic` name the prototype's supporting hues, which
 * restate the OKLCH-derived values the design-tokens package already gates.
 * Colour never carries meaning alone here: the category name is written beside
 * every swatch.
 */
export type Excerpt = {
  /** The article's opening, as the reading plane shows it. */
  readonly opening: string;
  /** A code block from the article, quoted exactly. */
  readonly code: string;
  /** A second, different excerpt, used as the writing card's plate. */
  readonly plate: string;
  /** The article's own `##` headings, in order. */
  readonly contents: readonly string[];
  readonly accent: string;
  readonly accentGraphic: string;
};

export const excerpts: Readonly<Record<string, Excerpt>> = {
  "vite-8-ships-rolldown": {
    opening:
      "Rolldown is the Rust bundler intended to replace both esbuild and Rollup inside Vite. For a long stretch the way to try it was rolldown-vite, a drop-in package you aliased over vite. That advice is now stale.",
    code: `curl -s https://registry.npmjs.org/vite/8.4.1 \\
  | jq '.dependencies | {rolldown, lightningcss}'`,
    plate: `                     rolldown         lightningcss
vite@8.4.1           ~1.3.4           ^1.33.0
rolldown-vite@7.3.1  1.0.0-beta.53    ^1.30.2

du -sh node_modules/.pnpm/@rolldown+binding-linux-x64-*
# 22M  @rolldown+binding-linux-x64-gnu@1.3.4
# 22M  @rolldown+binding-linux-x64-musl@1.3.4`,
    contents: [
      "What the registry actually says",
      "The transitive consequence",
      "Lightning CSS arrives the same way",
      "The general lesson",
    ],
    accent: "var(--accent-blue)",
    accentGraphic: "var(--accent-blue-graphic)",
  },

  "contrast-as-a-build-gate": {
    opening:
      "A monochrome design system removes hue as a tool. Everything that would normally be carried by colour has to be carried by grey value, weight and spacing instead. That makes contrast the single most load-bearing property in the palette.",
    code: `#737373 on #101010 -> 4.01:1   (AA needs 4.5:1)
#737373 on #171717 -> 3.78:1`,
    plate: `AssertionError: dark: fg-muted (#737373) on
  canvas (#101010) measured 4.01:1
Tests  2 failed | 36 passed (38)`,
    contents: [
      "The specification had a hole",
      "Encoding the rule instead of remembering it",
      "Proving the gate works",
      "What does not belong in the gate",
    ],
    accent: "var(--accent-amber)",
    accentGraphic: "var(--accent-amber-graphic)",
  },

  "typescript-6-not-7": {
    opening:
      "npm view typescript version returns 7.0.2. This repository pins 6.0.3. That gap is deliberate, and the reasoning is worth writing down because “use the latest” is the default instinct and it is wrong here.",
    code: `for p in @astrojs/svelte @astrojs/check svelte-check; do
  curl -s "https://registry.npmjs.org/\${p//\\//%2f}/latest" \\
    | jq -c '{name, peerDependencies}'
done`,
    plate: `@astrojs/svelte  9.1.6   ^5.3.3 || ^6.0.0
@astrojs/check   0.9.12  ^5.0.0 || ^6.0.0
svelte-check     4.7.9   ^5.0.0 || ^6.0.0`,
    contents: ["The toolchain has not opted in", "Pinning is the cheap half", "What this is not"],
    accent: "var(--accent-cyan)",
    accentGraphic: "var(--accent-cyan-graphic)",
  },
};
