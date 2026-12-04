# Design system

Round 02, 2026-12-04. The implementation is `src/routes/layout.css`; this document explains it and
records what was measured. Where the two disagree, the stylesheet is what ships.

Enforcement is `src/routes/design-system.e2e.ts`, not this page. Anything here that a test can
assert, a test does assert.

## What this system is

Six routes, one reusable component, four posts, two themes. It is a publication, not a product, so
the system is deliberately small: eight colour roles, nine type roles, one radius, one easing, no
icon set, no elevation, no component library.

The directive this round answered lists twenty candidate "engines" and twenty-seven documentation
files. Most are not built, and the omissions are listed under [Deliberately absent](#deliberately-absent)
with a reason each. A token nothing consumes is a liability, not an asset.

## Identity

An engineering publication that reads like print. The page is a column of text on paper, with no
interface around it. Everything that is not the writing is set small, in grey, in a sans face, and
stays out of the way.

| Principle                       | How it shows up                                                           |
| ------------------------------- | ------------------------------------------------------------------------- |
| Typography is the interface     | Newsreader at 20px/1.68 carries the page. There is no other visual system |
| Grey is a hierarchy, not a mood | Three ink levels, each with a measured job and a measured contrast        |
| The page is sharp               | One radius exists, 2px, and only controls use it. No shadow anywhere      |
| Chrome earns its place          | Header is a wordmark. Footer is three links. There is no navigation bar   |
| Nothing moves without a reason  | One transition on the whole site, on the only control                     |

## Colour

### Roles

Eight roles. Each is opaque and declared once per theme. The names predate this round and are kept:
`paper` is the page, `ink` is text, `rule` is a hairline, `surface` is an inset panel.

| Role        | Light              | renders   | Dark               | renders   | Used by                               |
| ----------- | ------------------ | --------- | ------------------ | --------- | ------------------------------------- |
| `paper`     | `oklch(98.6% 0 0)` | `#fafafa` | `oklch(18.5% 0 0)` | `#131313` | page, skip link, copy button          |
| `ink`       | `oklch(19% 0 0)`   | `#141414` | `oklch(92% 0 0)`   | `#e4e4e4` | body, headings, prose links           |
| `ink-muted` | `oklch(46.4% 0 0)` | `#595959` | `oklch(70.2% 0 0)` | `#9f9f9f` | lede, summaries, blockquote           |
| `ink-faint` | `oklch(54.5% 0 0)` | `#707070` | `oklch(60.5% 0 0)` | `#828282` | metadata, labels, footer, copy button |
| `rule`      | `oklch(89.4% 0 0)` | `#dcdcdc` | `oklch(34% 0 0)`   | `#383838` | hairlines, borders                    |
| `surface`   | `oklch(93.4% 0 0)` | `#e9e9e9` | `oklch(24.5% 0 0)` | `#202020` | code, inline and block                |
| `focus`     | `oklch(19% 0 0)`   | `#141414` | `oklch(92% 0 0)`   | `#e4e4e4` | the focus ring                        |
| `selection` | `oklch(87% 0 0)`   | `#d4d4d4` | `oklch(36% 0 0)`   | `#3d3d3d` | `::selection`                         |

Chroma is zero in both themes. The publication is monochrome, and that is the whole palette: there
is no accent, no success, no warning, no error, because nothing on the site has a state to report.

### Why the roles are opaque

They used to be alpha tints of the ink: `ink-faint` was `oklch(19% 0 0 / 0.6)`. That is elegant and
it makes contrast unmeasurable from the token, because the result depends on whatever sits behind
it. The Round 00 audit had to composite each role through a canvas to find out whether it passed.

Opaque values are measurable on their own, which is what lets a test assert them. The light values
were chosen to render the same pixels the tints did, verified in the browser: every light figure in
the table above matches the Round 00 measurement exactly.

### Contrast, measured

Composited in the browser with a canvas, because Chrome returns a computed colour in the space it
was authored in and reading an `oklch()` string as RGB reports near-black for everything. Figures
are the rendered ratio, not a calculation from the declared value.

| Pair                              | Light | Dark  | Needs | Criterion             |
| --------------------------------- | ----- | ----- | ----- | --------------------- |
| `ink` on `paper` (body, headings) | 17.65 | 14.61 | 4.5/3 | 1.4.3                 |
| `ink-muted` on `paper` (lede)     | 6.71  | 7.02  | 4.5   | 1.4.3                 |
| `ink-faint` on `paper` (metadata) | 4.74  | 4.83  | 4.5   | 1.4.3                 |
| `ink` on `surface` (code)         | 15.17 | 12.81 | 4.5   | 1.4.3                 |
| `ink-faint` on `paper` (copy btn) | 4.74  | 4.83  | 4.5   | 1.4.3                 |
| `focus` on `paper`                | 17.65 | 14.61 | 3     | 1.4.11                |
| `ink` on `selection`              | 12.43 | 8.54  | 4.5   | 1.4.3                 |
| `rule` on `paper`                 | 1.31  | 1.58  | none  | decorative, see below |

`rule` is exempt. 1.4.11 covers components and graphical objects needed to understand content; a
hairline separating two sections is neither, and the sections are already separated by space and by
type. That is a judgement, recorded so a later round can disagree with it knowingly.

**The faint roles have about 5% of headroom.** `ink-faint` clears 4.5 at 4.74 in light. There is no
room to lighten the greys or darken the paper. `src/routes/design-system.e2e.ts` fails the build if
anyone tries; it was proved by mutation, not assumed.

### Dark is engineered, not inverted

Three things differ from a flip of the light theme:

1. **Text stops at `oklch(92%)`, not white.** Full white on near-black haloes.
2. **The rule lifts further than its light counterpart drops.** 1.58 against 1.31. A small delta
   disappears on a dark surface.
3. **`ink-faint` sits higher in its own ramp** (60.5% against the light 54.5%) to land at 4.83
   rather than scraping 4.5.

What is deliberately the same: the surface separates from the paper by 1.14 in dark and 1.16 in
light, so a code block reads as equally inset in both.

### Theme selection

`prefers-color-scheme` only. No toggle, no storage, no script, so there is no flash of the wrong
theme and nothing to hydrate. `color-scheme: light dark` is declared both in `src/app.html`, which
applies before any stylesheet loads, and in the base layer.

`theme` is still a registered URL parameter in `src/lib/url-params.ts` and still does nothing. That
is now a deliberate choice rather than an oversight; see `docs/decisions.md`.

## Typography

Two web faces. Newsreader reads, Inter labels, and code uses whatever monospace the reader has,
because a third web font is another blocking request on a page whose whole point is the text.

| Role       | Size                     | Line height | Tracking | Face       | Used by                       |
| ---------- | ------------------------ | ----------- | -------- | ---------- | ----------------------------- |
| `display`  | `clamp()` 38.4 to 64px   | 1.12        | -0.014em | Newsreader | the index headline            |
| `headline` | `clamp()` 35.2 to 57.6px | 1.1         | -0.014em | Newsreader | article and page titles       |
| `title`    | 27px                     | 1.2         | —        | Newsreader | post titles in the list, `h2` |
| `lede`     | 21px                     | 1.55        | —        | Newsreader | summaries, standfirsts        |
| `body`     | 20px                     | 1.68        | —        | Newsreader | prose                         |
| `small`    | 18px                     | 1.6         | —        | Newsreader | list summaries, empty state   |
| `code`     | 15px                     | 1.65        | —        | monospace  | code blocks                   |
| `meta`     | 12.5px                   | 1.5         | —        | Inter      | dates, tags, reading time     |
| `label`    | 11px                     | 1.4         | 0.18em   | Inter      | section and category labels   |

Three rules hold this together:

- **A role is a set of tokens that travel together**, written as Tailwind v4's `--text-<name>`,
  `--text-<name>--line-height` and `--text-<name>--letter-spacing`.
- **Tracking is declared per size, never once on `body`.** An `em` value computes against the
  declaring element and inherits as absolute pixels, so a shared value leaves large headings
  under-tracked.
- **Every `clamp()` interpolates over the same 375px to 1440px range**, dividing by `66.5625`. Per
  role ranges drift apart the first time a breakpoint moves.

Measured: the display role reaches exactly `4rem` at 1440px and 38.4px at 320px, so the scale hits
its ceiling at the intended width rather than near it.

### Reading measure

640px column, 28px gutters, 584px of text. Measured from this site's own glyph distribution rather
than assumed: **72 characters per line** on an article at 1440px, inside the 45 to 75 band.

`code` is the one role that is not Newsreader-relative. 15px monospace against 20px serif looks
subordinate rather than small; it was 12.48px before this round, which was 62% of the body and the
most-reported legibility complaint in the Round 00 visual audit.

## Spacing, geometry and layout

Spacing comes from Tailwind's default `0.25rem` step. There is no bespoke scale, because nothing
needed one and a second scale is a second thing to keep in step.

| Container | Width | Alignment | Used by                                          |
| --------- | ----- | --------- | ------------------------------------------------ |
| reading   | 640px | centred   | header, article header, prose, post list, footer |

That is the whole layout system: one column, one width, on every route. The footer used to be
760px, which put its text 60px left of the column every other element shares. It is 640px now.

**Geometry.** One radius, `--radius-control: 2px`, used by the skip link and the copy button and
nothing else. Hairlines are 1px `--color-rule`. There is no shadow and no elevation scale: the
single layer that could need one, the code panel, is expressed as a surface instead.

## Motion

The publication does not animate. That is the design, not an omission.

| Token             | Value                           | Used by                     |
| ----------------- | ------------------------------- | --------------------------- |
| `--duration-fast` | 120ms                           | copy button colour on hover |
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | the same                    |

One transition exists, on the only control on the site. A `prefers-reduced-motion: reduce` block
neutralises animation, transition and scroll behaviour site-wide; it has almost nothing to suppress
today and bounds whatever Round 03 adds. Asserted by test.

## Components

| Component         | Where                                       | Notes                                                                        |
| ----------------- | ------------------------------------------- | ---------------------------------------------------------------------------- |
| `PostList`        | `src/lib/components/PostList.svelte`        | the only reusable component. Has an empty state                              |
| Media             | `src/lib/media/`                            | image, gallery, comparison, video, audio. Round 04                           |
| Code              | `src/lib/code/`                             | the `pre` every fence renders through, with its copy button. Round 04        |
| Skip link         | `.skip-link` in `src/routes/+layout.svelte` | off screen until focused, 137 by 39 when it is                               |
| Code block + copy | `@mdsvex/plugin-code-blocks`, restyled      | see below                                                                    |
| Article header    | `src/routes/p/[slug]/+page.svelte`          | label, title, lede, byline                                                   |
| Search            | `src/lib/search/`                           | field, dialog, command list. Bits UI behaviour, this system's skin. Round 06 |
| Prose             | `.reading` in `src/routes/layout.css`       | styles markdown output, not components                                       |

One button, one input, one dialog, and no forms. Round 06 added the search field, the dialog it
opens and the list inside it; everything else, from select and switch to tabs, breadcrumb and
pagination, is still absent, because nothing on the site needs it. Building the rest would be
inventory, not design.

### The code block is borrowed, and now adopted

`@mdsvex/plugin-code-blocks` ships a copy button that announces its result, which is worth keeping.
It also shipped a look that was foreign to the site: Newsreader at 12.8px, `Canvas` white rather
than the paper, and a 4px radius that was the only radius anywhere.

It now uses Inter, `--color-paper`, `--color-rule` and `--radius-control`. Its actions row is out of
the overlay and sits above the code, because the button was covering the first line on a phone.

**Its stylesheet is unlayered, so the overrides are unlayered too.** An unlayered rule beats every
layered one whatever the specificity, so a rule inside `@layer components` loses to the plugin even
at higher specificity. Outside the layer, these rules win on specificity, because the plugin wraps
its own selectors in `:where()`. This is recorded in `docs/gotchas.md`.

## Media

Round 04. Markdown is the authoring interface: `![alt](./diagram.svg)` renders a `<picture>` with
an avif and a webp source, the file's own width and height, `loading="lazy"`, and a link to the
full size file that the lightbox intercepts. `:::figure`, `:::gallery`, `:::compare`, `::video`,
`::audio`, `::youtube` and `::vimeo` are directives, not components to import.

| Rule                     | Value                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------- |
| Figure and embed spacing | `2.2rem` block margins, against the prose rhythm of `1.3em`                           |
| Caption                  | Inter at `--text-meta`, `--color-ink-faint`, 0.7rem below the media                   |
| Figure number            | `--color-ink-muted` at 500, when a figure has an id and the numbering plugin names it |
| Raster edge              | 1px `--color-rule`, because a screenshot carries its own white                        |
| Vector edge              | none: a diagram is drawn in the page's own ink and a frame boxes a box                |
| Gallery slide            | 86% of the strip, so the next image is visibly cut                                    |
| Lightbox                 | `--color-paper` with ink icons, in both themes                                        |

Three libraries are involved and none is in any page's initial download: PhotoSwipe opens on the
first click, Embla takes over a gallery that is already scrollable, and img-comparison-slider
upgrades a figure that is already two images. Each is gated in `src/routes/media.e2e.ts`.

## Code

Round 04. A fence is the authoring interface, and the highlighter runs at build time, so a reader
without javascript gets the same highlighted panel as everyone else. `docs/decisions.md` lists
every word a fence understands.

| Role                     | Value                                                                              |
| ------------------------ | ---------------------------------------------------------------------------------- |
| Panel                    | `--color-surface`, no radius, full bleed to the panel edge                         |
| Title                    | mono at `--text-meta`, `--color-ink-muted`, on a ruled row above the code          |
| Caption                  | Inter at `--text-meta`, `--color-ink-faint`, below the panel                       |
| Code                     | `--text-code` at 0.9375rem, line height 1.65, the reader's own monospace           |
| Comment                  | `--color-ink-faint`, italic                                                        |
| Keyword, function, type  | `--tok-keyword` `--tok-function` `--tok-type` at weight 500                        |
| String, number, property | `--tok-string` `--tok-number` `--tok-property`                                     |
| Prompt, output           | `--color-ink-faint`, `--color-ink-muted`: a terminal needs no emulator             |
| Added, removed line      | an 11% band of `--color-added` / `--color-removed`, and a `+` or `-` in the gutter |
| Marked line              | a 7% ink band and a 2px ink bar, never colour alone                                |
| Copy button              | 26px icon target, ink-faint at rest, `--color-added` when copied                   |

Every colour in that table is measured against the panel by the contrast gate, in both themes, on
every run.

## Search

Round 06. A field below the RSS link opens a dialog over the page; it is the only overlay on the
site, and the only place where a surface sits above the paper.

| Role           | Value                                                                             |
| -------------- | --------------------------------------------------------------------------------- |
| Field          | full width of its column, `--color-rule` border, `--radius-control`, ink-faint    |
| Field, hovered | ink, and the border to `--color-ink-faint`                                        |
| Key hint       | the reader's own modifier, named after mount, hidden on a coarse pointer          |
| Overlay        | 32% `--color-ink`, no blur                                                        |
| Panel          | `--color-paper`, one hairline border, no radius and no shadow, 34rem at 12vh      |
| Input          | Inter at 1rem, placeholder in ink-faint, no focus ring of its own                 |
| Result title   | the serif at 1.0625rem, ink                                                       |
| Result tag     | the label role, uppercase, ink-muted, right of the title                          |
| Result excerpt | Inter at `--text-meta`, ink-muted, the matched words on `--color-selection`       |
| Selected       | `--color-surface`, the same inset the code panel uses                             |
| Note           | searching, nothing matched, and the index missing: all three in ink-faint at meta |

The panel has no shadow because nothing else on the site has one. It is told apart from the page
by the overlay beneath it and by its own hairline, which is how every other edge here is drawn.

## Accessibility

Target is WCAG 2.2 AA. What is asserted on every run, per theme, per route:

- every rendered text role clears its own threshold, large text included
- every colour token resolves
- the focus ring clears 3:1 against the page
- no route scrolls sideways at 320, 375, 390, 430, 768, 1024, 1280, 1440 or 1920
- axe reports no violation under `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`
- one `main`, one `nav`, the skip link focusable first and over 24 by 24

The layout owns `<main id="content" tabindex="-1">`, so there is exactly one landmark and the skip
link has exactly one target. The header's home link has no `nav` of its own: a one-link navigation
landmark is noise, and 2.4.1 is what the skip link answers.

Forced colours was probed rather than assumed. The skip link, its focus ring and the copy button
keep system colours and stay visible; the code panel gets a `CanvasText` border, because that mode
flattens the surface it otherwise relies on.

**Not verified:** no screen reader was run, and no physical device was used. Chromium only; WebKit
cannot launch on this machine (`docs/gotchas.md`). Browser zoom to 400% was not driven directly,
though the 320px pass is the usual proxy for 1.4.10.

## Governance

For anyone changing the look:

1. Use a role. If a colour is not one of the eight, ask what role it plays before adding a ninth.
2. Use a type role whole. Size without its line height and tracking is half a decision.
3. Run `npx playwright test design-system` before calling a visual change done. It is faster than
   reasoning about contrast and it has already caught one regression that was invisible by eye.
4. Check both themes. Dark is not a filter over light and will not follow a light-only change.
5. A new radius, shadow or easing needs a reason in `docs/decisions.md`. There is one of each today.
6. Do not add a token nothing consumes.

## Deliberately absent

| Not built                       | Why                                                                                                                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primitive colour ramp           | Eight roles, two themes, zero chroma. A ramp underneath would be indirection for sixteen values                                                                         |
| Accent, success, warning, error | Nothing on the site has a state to report                                                                                                                               |
| Icon system                     | Three inline SVGs: clipboard, check, cross for copying, and a magnifier for search. A family would be 200 unused files                                                  |
| Elevation and shadow scale      | One inset surface, no overlays                                                                                                                                          |
| Component library of our own    | Bits UI supplies the dialog's and the command list's behaviour, styled entirely from these tokens. Wrapping it in house components would add a layer with nothing in it |
| Full bleed and wide media       | One column, one width, on every route. A wide diagram is read by opening it, which the lightbox does                                                                    |
| Theme toggle and engine         | `prefers-color-scheme` answers it with no JavaScript                                                                                                                    |
| Spacing scale of our own        | Tailwind's step was never the problem                                                                                                                                   |
| Design laboratory route         | Storybook is installed and already renders `PostList`                                                                                                                   |
| Token build pipeline            | Sixteen values in one file                                                                                                                                              |
| Screenshot regression suite     | Fonts load from Google, so a pixel baseline is network-dependent. Self-hosting is Round 03; the assertions above cover what a baseline would have caught                |

## Open

| Item               | Note                                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Self-hosted fonts  | Four render-blocking requests to Google, and a visitor IP leak. Blocks both a strict CSP and deterministic screenshot testing. Round 03 |
| `og:image`         | F-02's remaining half. A design asset, still unmade                                                                                     |
| Typo tolerance     | The index matches prefixes and stems, not transpositions. Adding it means an engine this site does not run                              |
| Screen reader pass | None available in this environment                                                                                                      |
| Contrast headroom  | 5% on the faint roles, now guarded by a test rather than by care                                                                        |
