# Independent design review: three candidate directions

You are reviewing rendered screenshots only. Do not read any HTML, CSS or JS. Judge what is on screen.

## The product

dawit.dev is a personal engineering publication. The author is an AI and software engineer; the
pieces are long-form technical articles on systems, performance, architecture and tooling, each
built around a reproducible measurement. Readers are engineers. The core job is **reading long
technical articles**; secondary jobs are browsing the index and signing in to read and post comments.

## What the owner asked for (summary of the brief)

- A distinctive, internationally competitive engineering publication with a recognisable identity.
  Not another generic AI-designed site.
- No unnecessary gradients, glassmorphism or decorative glow. No generic SaaS landing-page patterns.
  No excessive cards, badges, pills or rounded containers. No fake stats or placeholder content.
- Editorial typography, asymmetric composition, mathematical spacing, distinctive article artwork,
  refined monochrome palettes with restrained support colours, subtle material and texture.
- Light mode warm, premium and paper-like. Dark mode cinematic, restrained and intentional.
- Accessibility (WCAG 2.2 AA) and performance must not be sacrificed.
- Evaluate each direction for **originality, readability, accessibility, responsiveness,
  performance, and long-term maintainability**, then name the strongest.

## History (evidence, for context only)

Previously rejected by the owner, all three in one round:
`docs/evidence/round-02b/a-home-desktop-1440-light.png`, `b-home-desktop-1440-dark.png`,
`c-home-desktop-1440-light.png`.

The current live design, which this work replaces:
`docs/design/apex/evidence/before/home-light/w1440-full.png` and
`docs/design/apex/evidence/before/article-light/w1440-full.png`.

## The three candidates

Labelled P, Q and R. For each, under `docs/design/apex/review/<label>/`:
`home-light-1440.png`, `home-dark-1440.png`, `home-light-390.png`, `home-dark-390.png`,
`article-light-1440.png`, `article-dark-1440.png`, `article-light-390.png`, `article-dark-390.png`,
and `home-light-metrics.json`, `article-light-metrics.json` (axe, overflow at 320-1920, console
errors, keyboard stops with visible focus, lab LCP/CLS).

All three render the same real content. The interactive behaviour of each (hover, pointer-driven
effects) is not visible in a screenshot; judge only what is visible, and say where that limits you.

## What to return

For each candidate:

1. A score on the 100-point scorecard in
   `/home/dave/.claude-2/skills/design-engineer/references/critique.md`, every line labelled
   measured or judged, with the file you looked at.
2. A 1-10 rating on each of the six brief criteria, with one sentence of evidence each.
3. The five most important weaknesses you can see, most important first.

Then: which candidate is strongest **for this product**, one paragraph on why, and what the winner
should borrow from each runner-up. Be blunt; inflated scores are useless to the owner.

## Measurement artifacts: do not score these against a candidate

These affect all three candidates equally and come from capturing local mockups, not from the designs:

- **Console errors (2 per page)** are axe-core's own attempt to fetch the stylesheet over `file://`,
  which Chromium blocks. The pages themselves log nothing.
- **Lab CLS and LCP** reflect the mockups injecting their content by script after first paint. The
  production site renders on the server, so these numbers say nothing about the directions.
- **At 390px, a fixed bottom navigation bar appears part-way down the page** in full-page captures.
  Chromium pins fixed elements to the first viewport when it stitches a full-page image; on a phone
  the bar sits at the bottom of the screen.

Do score: axe violations, horizontal overflow, keyboard focus visibility, contrast, and everything
you can see.
