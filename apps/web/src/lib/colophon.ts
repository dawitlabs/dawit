/**
 * How the publication is made. Every entry is a fact about this repository
 * that can be checked against it: a version from the catalogue, a setting from
 * the Astro config, a licence from the vendored font. Used by the home page's
 * masthead box and the about page.
 */
export const colophon = [
  {
    term: "Built with",
    detail:
      "Astro 7 with static output, so a published article is plain HTML that depends on no running service. Svelte 5 islands carry the theme switch, the account controls, the phone navigation and the comments, which load only when they scroll into view. Nothing else ships as an interactive component.",
  },
  {
    term: "Styled with",
    detail:
      "Hand-written CSS in cascade layers, compiled by Lightning CSS. Colour, spacing, type and motion are defined once in TypeScript and emitted as custom properties, and the contrast of every text role against every surface it is used on is a build gate rather than a judgement call.",
  },
  {
    term: "Set in",
    detail:
      "Geist Sans and Geist Mono, subset and self-hosted, under the SIL Open Font License 1.1.",
  },
  {
    term: "Written in",
    detail:
      "Markdown, rendered through unified, with syntax highlighting by Shiki that carries both themes at once so switching needs no JavaScript.",
  },
  {
    term: "Checked by",
    detail:
      "Gates that run on every change: lint, formatting, types, unit, property and database tests, the production build, a check that the Content Security Policy covers every inline script, size and per-route budgets, dependency boundaries, unused code, and browser tests in both themes on desktop and phone. Each one was made to fail before it was trusted.",
  },
] as const;
