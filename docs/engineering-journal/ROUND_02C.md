# Round 02C: one homepage prototype, from a measured reference

Date: 2026-12-05. Verdict: **one runnable prototype at `/studio/round-02c/`, awaiting visual
approval. No public route has changed.**

## Why this round exists

All three round 02B directions were rejected, with the instruction that the next direction be built
only after approved visual references and an agreed composition. Both halves now exist: the
reference was named in writing (clerk.com, and clerk.com/blog), and the composition was agreed
before any code was written. Only the composition is in question here; the engineering foundation,
the content, the tokens and the gates are untouched.

## The reference was measured, not described

clerk.com and clerk.com/blog were opened in Chromium at 1440x900 and 390x844, in light and dark, and
their rendered geometry and computed styles were recorded. Seven of the eight captures succeeded;
`home-desktop-1440-dark` timed out during its full-page screenshot and its measurements came from
the light pass, which is the same document.

The first attempt waited on `networkidle` and timed out on every page: clerk.com runs a WebGPU hero
and a WebRTC connection, so its network never goes quiet. `load` plus a fixed settle worked.

What the measurements said, and what each one changed here:

| Measured on clerk.com                                                            | Taken into this prototype                                           |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1264px container, 32px padding, a 1200px grid of four 297px columns, 4px gutters | the same grid, verified in the browser as `297px 297px 297px 297px` |
| h1 at 56px / 64px line / weight 700 / tracking -1.96px (-0.035em)                | 56px / 700 / -0.034em, from a `clamp()` interpolating 375 to 1440   |
| section heads 32px/600/-0.015em; lede 18px/400 with tracking left at zero        | 32px/600/-0.018em; lede 18px/400 at tracking zero                   |
| UI text 13px weight 500, tracking zero                                           | 13px/500/0 for nav, tabs and metadata                               |
| six shadow layers, all at 5% alpha, each doubling the previous blur              | `--shadow-stage`, the same ramp against this project's `#171717`    |
| cards ringed with a 0.5px `box-shadow`, not a border                             | `--ring`, so a hairline costs no layout box                         |
| radius 8px on surfaces, 6px on controls                                          | the same two values, plus 10px for the stage                        |
| hero is headline, one grey line, then a full-width stage. No buttons.            | the same shape                                                      |

**What was deliberately not taken.** Clerk's neutrals are cool (`#F7F7F8` ground, `#131316` ink);
this publication's ramp is achromatic and already defined in `@blog/design-tokens`, so it is
restated verbatim rather than replaced. Clerk's nine-card dark bento was also left alone: it is the
repetitive-card pattern the brief rules out, and three articles cannot fill it honestly.

## The composition was agreed before implementation

Three choices were put up as ASCII layouts and answered before any file was written:

| Decision      | Chosen                                                                                  |
| ------------- | --------------------------------------------------------------------------------------- |
| Hero stage    | the reading experience itself: index behind, article in front, contents rail behind     |
| Navigation    | a floating rounded bar inset from the page edge, as measured on Clerk                   |
| First section | an asymmetric lead spanning two columns, with two half-weight entries stacked beside it |

The navigation question existed because the brief both praised Clerk's navigation and ruled out
floating pill navigation, and Clerk's navigation is a floating rounded bar. That conflict was
settled by asking rather than by guessing.

## What the prototype renders

`/studio/round-02c/`, noindex and linked from nothing. It carries the navigation, the hero and the
first content section only; article pages, the archive, the footer and any admin surface are out of
scope for this round.

**Every string on the page already existed.** The headline is `site.tagline`, the hero standfirst is
`site.intro[0]` and the writing standfirst is `site.intro[1]`, all verbatim. Article titles,
descriptions, categories and dates come from the content collection; reading times are computed from
the source text.

`src/data/round-02c-excerpts.ts` holds the material the illustrations show, each line quoted from the
article it belongs to:

| Article                         | Hero stage shows                                    | Writing card shows                                           |
| ------------------------------- | --------------------------------------------------- | ------------------------------------------------------------ |
| Vite 8 ships Rolldown           | its opening and its `curl ... \| jq` registry query | the registry comparison table and the `du -sh` binding sizes |
| A monochrome palette            | its opening and the two measured failing ratios     | the assertion output, `2 failed \| 36 passed (38)`           |
| Why this repo pins TypeScript 6 | its opening and the peer-range shell loop           | the three declared peer ranges                               |

The hero and the cards deliberately quote different parts of the same article, so the two sections do
not repeat each other.

**The AI engineering pillar has no article yet.** The brief lists it as a demonstration subject;
there is no published piece on it, and inventing one would put fabricated work on the homepage. It is
named in the hero standfirst, in Dawit's own words, and nowhere else. The slot stays empty until
there is something real to put in it.

## Decisions worth recording

**The flanking planes are decorative and marked so.** Both carry `aria-hidden`, because the index
plane duplicates the three entries that appear as real links further down the page, and the contents
rail belongs to an article page rather than to this one. Recession is expressed as scale, blur and a
scrim rather than as opacity on the text, so the text keeps the contrast it measures at.

**The reading plane's title is a paragraph, not a heading.** It is a picture of another page's
heading. As an `h3` under the `h1` it put a level-two gap in the outline, which axe reported as
`heading-order`; as a paragraph the document outline is `h1` then `h2 Writing` then the three entry
`h3`s.

**The phone is a different composition, not a narrower one.** Below 900px the flanking planes are
removed rather than shrunk, because a blurred plane behind a 390px-wide card reads as a rendering
fault. Below 680px the tab strip becomes one horizontally scrollable row so each label stays on a
single line, and the headline switches from `text-wrap: balance` to `pretty`, since balancing a long
headline at 34px left one word alone on the first line.

**Nothing animates on load.** The only entrance animation belongs to a tab change, and it is
retriggered by a class rather than by element creation, because toggling `hidden` does not replay a
CSS animation.

## Two defects found by measuring rather than by looking

**Horizontal overflow at 320px and 375px.** `document.documentElement.scrollWidth` was 389 against a
320px viewport. The cause was `min-width: auto` on the card ancestors: a `pre` with `white-space: pre`
contributes its longest line as a min-content width, and `overflow: hidden` on the `pre` does not stop
that propagating to the grid track. Fixed with `min-width: 0` on the card, its figure, its body and
the stack, plus `grid-template-columns: minmax(0, 1fr)` on the stack. A right-edge mask now makes a
clipped excerpt read as clipped on purpose.

**The first capture included the dev server's toolbar.** It sat over the hero's code block and is not
part of the design. Captures now hide it; it does not exist in the built output.

## Measured results

| Gate                                                        | Result                                                       |
| ----------------------------------------------------------- | ------------------------------------------------------------ |
| `pnpm lint`                                                 | **EXIT 0** (one pre-existing warning in `WeightChart.astro`) |
| `pnpm fmt:check`                                            | **EXIT 0**, 91 files                                         |
| `pnpm typecheck`                                            | **EXIT 0**, 0 errors, 0 warnings, 0 hints, 759 files         |
| `pnpm build`                                                | **EXIT 0**, 16 pages                                         |
| `pnpm size`                                                 | **15.46 kB JS, 6.64 kB CSS** gzip, unchanged                 |
| `pnpm deps:validate`                                        | **EXIT 0**, 0 violations                                     |
| `pnpm knip`                                                 | **EXIT 0**, 0 unused                                         |
| axe-core, 1440 and 390, light and dark                      | **0 violations**                                             |
| Console errors, same four combinations                      | **0**                                                        |
| Overflow at 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | **none**; `scrollWidth` equals `innerWidth` at every width   |
| Keyboard                                                    | 11 stops, every one with a visible focus ring                |

The size budget is unchanged because the prototype's CSS is served from `public/studio/round-02c/`
rather than imported, so it never enters the `_astro` bundle the budget measures. That is also what
keeps the proposal visually isolated: it loads none of the site's stylesheets.

The browser suite was not re-run. It asserts the production routes, none of which changed, and the
prototype is not wired into it.

Evidence is in `docs/evidence/round-02c/`: the first viewport at 1440 and 390 in both themes, plus
the `metrics.json` the figures above come from. Only `metrics.json` is tracked; `.gitignore`
excludes `docs/evidence/**/*.png`, so the screenshots stay on disk beside it as every earlier round's
captures do.

## If this direction is approved

The prototype uses the **unsubsetted** Geist Variable already vendored under
`apps/web/public/studio/fonts/`, because the display role is weight 700 and production currently
ships a 400-600 subset. Approving this direction means widening that subset through
`tooling/fonts/subset.sh` and re-measuring the font budget before any of it reaches a public route.

The navigation links point at `/writing/` and `/rss.xml`, which exist. Following either leaves the
prototype for the production pages, which still carry the rejected composition.
