# Round 03: APEX

Date: 2026-12-07. Branch `feat/apex`, ten commits on top of `a0bfe39` (the build serving
dawit.dev). **Not pushed and not deployed.** The brief is kept verbatim at
`docs/design/apex/BRIEF.md`.

## What happened

1. **Baseline.** The deployed design was captured on 8 pages in both themes at 8 widths
   (`docs/design/apex/evidence/before/`) and measured with Lighthouse on production. Two defects
   surfaced and were fixed on the spot: three islands each fetched the session, tripping the auth
   rate limit (`ffa4e53`), and the About colophon misdescribed the islands (`b767c76`).
2. **Directions.** Three genuinely different directions were built as live mockups from the real
   content: A "Sheet" (Swiss, a drawing set), B "Issue" (editorial, a magazine in one ink), C
   "Bench" (laboratory, dithered specimens). Each was measured and refined twice (13 defects fixed
   by measurement). A blind independent review scored B 74, A 70, C 67 and prescribed changes; a
   fourth, "B refined", was built from that prescription. Record: `docs/design/apex/DIRECTIONS.md`.
3. **The gate.** Dawit chose B refined by sight. That was the one question asked, as his rule
   after round 02B requires.
4. **Implementation.** Tokens, chrome, cover objects, front page, article, index, every other page,
   motion (`a791f17` to `1e9d5e8`).
5. **Verification, three passes.** Pass 1: gates and the browser suite, which caught real defects
   (a reading rule that never moved, a theme thumb that sat still under the View Transition, 40 px
   theme buttons, controls without press feedback, an inconsistent measure). Pass 2: the first full
   capture of the build (a tablet with no navigation, misaligned titles and legends). Pass 3: an
   independent review of the built site, 71/100 before its console-error cap, whose real findings
   were fixed (`ae2015c`): key numbers in the index, a flat extrusion, the accent kept for state,
   a 58ch measure, headline first on phones, a 1024 px masthead wrap, and smaller bugs.

## Results

|                                                                    | Before            | After             |
| ------------------------------------------------------------------ | ----------------- | ----------------- |
| Public JS (gzip)                                                   | 98.68 kB          | 49.51 kB          |
| Lighthouse mobile, local medians: home / writing / article / about | 88 / 91 / 94 / 92 | 96 / 97 / 94 / 97 |
| Lighthouse desktop, all four                                       | 100 (one 99)      | 100               |
| axe, 16 page and theme combinations                                | 0                 | 0                 |
| Pages with a focus stop lacking a visible indicator                | 2                 | 0                 |
| Animations under reduced motion, article                           | 9                 | 1 (scroll-linked) |
| Horizontal overflow, 320 to 1920                                   | none              | none              |

Details: `docs/design/apex/PERFORMANCE.md`, `docs/design/apex/ACCESSIBILITY.md`. Before and after
side by side: `docs/design/apex/compare.html`. Specifications: `docs/specifications/DESIGN_SYSTEM.md`,
`docs/specifications/MOTION_SYSTEM.md`. Decisions: ADRs 0010 to 0012.

## Tests

Lint, types (Astro and Svelte, warnings as errors), unit and property tests (98 token tests),
size budgets, dependency rules and unused-code checks all pass. **Formatting fails on seven files
unchanged since before this round** (two Drizzle metadata files, two API routes, one test, one
tooling script, one earlier mockup); they were left alone rather than reformatted out of scope.
The browser suite's last full run passed 171 of 173; both failures were press tests reading a
transition at a fixed delay, fixed to poll and then 50 of 50 on repeat.

One test fails intermittently for a reason outside this round: "no console errors on the reading
path" hits the auth API's rate limit, 30 requests a minute per IP across every auth endpoint,
because the suite loads about 190 pages from one address. The baseline capture hit the same 429s
before APEX. The recommended fix is a separate, higher limit for `/get-session`, which only reads
the caller's own session; it was not made because it changes security configuration.

## Remaining weaknesses

- **Article mobile Lighthouse is 94**, one under the brief's 95, with blocking time up from a 2 ms
  to a 107 ms median. Not profiled; the 26-layer 3D cover is the likeliest cost.
- The cover object is expensive in software-rendered browsers (it starved frame production enough
  to make press tests flaky). On a GPU it is ordinary composited layers.
- **No newsletter.** None existed, and the Resend domain is unverified, so a signup could not send;
  RSS is the subscription path. Building one is a product decision with backend work.
- Screen readers were not tested. Signed-in flows were not re-verified visually.
- Only three articles exist, all short, so long-article states (tables, figures, footnotes, many
  index rows) are styled but barely exercised. No article has a diagram.
- Every new article needs its key number chosen; the fallback is its ordinal.

## Release readiness

**Ready for Dawit's review on a preview deployment, not yet for production.** Everything measured
is clean or better than before, and the gates pass except the pre-existing formatting files. What
stands between this and production: Dawit seeing it on a real device, a decision on the article's
94, and the auth rate-limit change (or acceptance of it). Deploying needs his authorisation.

## Follow-up, same day

`295925a`, shipped at Dawit's "prod": the article's mobile score fixed (PageSpeed Insights on
production: 100 in all four categories, LCP 1.1 s, TBT 0 ms) and `/get-session` given its own
limit of 120 a minute (35 live reads in a row all return 200). The browser suite passed 173 of 173.
The "Remaining weaknesses" entries for the article's 94 and the flaky rate-limit test are closed.
