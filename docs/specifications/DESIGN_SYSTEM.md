# Design system specification

The design of dawit.dev is **APEX "B refined"**, chosen by sight on 2026-12-07 from four built and
measured directions (`docs/design/apex/DIRECTIONS.md`). Tokens are defined once in TypeScript,
verified by tests, and emitted as CSS custom properties. No component contains a literal colour:
`packages/design-tokens/src/primitives.ts` is the only file permitted to hold a hex value, and
`dependency-cruiser` keeps the package free of workspace imports, which is what lets it be the base
of everything else. Motion has its own specification, `MOTION_SYSTEM.md`.

## Identity

An engineering publication, set like a magazine and printed in one ink. Uncoated paper, warm-black
ink, one ultramarine. Each article has a **cover object**: the number the piece turns on, drawn as
an ink face over a tonal extrusion on a drafted ground line, with numbered callouts whose values
are quoted from the article ([ADR 0011](../adr/0011-cover-objects-are-content.md)).

The structure is editorial rather than app-like: a masthead with a double rule, ruled section
heads instead of cards, a numbered back catalogue, code set as numbered exhibits, a pull quote in
the accent, and an editor's letter in the author's own words.

What it deliberately does not do: gradients, glass, glow, pills, lifted cards, decorative
illustration, or colour that decorates. The accent marks state and the value that matters, and
nothing else.

## Colour

The neutral ramp is tinted warm, OKLCH hue 70, at a chroma of 0.004 to 0.012 that falls back toward
zero at both ends, so the lightest step reads as stock rather than cream and the darkest as warm
black rather than brown. Each step holds the WCAG relative luminance of a reference grey
(`neutralTone`), so the tint moves hue and never value; `tokens.test.ts` asserts that property
rather than the hex strings. Every value was derived by `tooling/apex/derive-palette.mjs`, which
walks OKLCH lightness until each colour clears its floor.

| Role          | Light                      | Dark                  | Notes                                      |
| ------------- | -------------------------- | --------------------- | ------------------------------------------ |
| canvas        | `#F8F5F2` paper            | `#0E0C09` warm black  |                                            |
| surface       | `#FEFBF9`                  | `#161310`             | only what floats: the search dialog, menus |
| surface-hover | `#F0EDEA`                  | `#1D1A16`             | the code plate, and hover washes           |
| fg-primary    | `#161310` ink              | `#F8F5F2` paper-white |                                            |
| fg-secondary  | `#443F39`                  | `#C1BDB8`             |                                            |
| fg-muted      | `#68625C`                  | `#8B857F`             |                                            |
| border        | `#E2DFDB`                  | `#292622`             | decorative hairline, not gated             |
| border-strong | `#8B857F`                  | `#68625C`             | control boundaries, gated at 3:1           |
| accent-blue   | `#2144C2` riso ultramarine | `#96B6FE` periwinkle  | the interface's one accent                 |
| focus-ring    | accent-blue                | accent-blue           |                                            |
| object-face   | `#161310`                  | `#F8F5F2`             | the cover's face is the text ink           |
| object-near   | `#6C6864`                  | `#66625E`             | the extrusion: one flat tone, a second ink |

**Where the accent appears:** the focus ring, the current page's rule in the masthead and tab bar,
the short rule before a kicker, the callout value an article turns on, link underlines and their
hover, the rule over a pull quote, an index title under the pointer, the "newest" mark, and the
reading rule. Text set in the accent is limited to values and links; the pull quote, exhibit
numbers and the editor's quotation marks are ink. The first build used the accent on all of
those, and the independent review read it, correctly, as decoration. Cyan,
green, amber and orange exist for syntax highlighting only, derived to clear 4.6:1 on the canvas,
the surface and the code plate.

The dark muted grey has a history worth keeping: a specified `#737373` measured 4.01:1 on the dark
canvas and failed AA, which is why contrast is a build gate
([ADR 0003](../adr/0003-contrast-as-a-build-gate.md)). The current ramp's dark muted step measures
5.36:1.

## Measured contrast, every gated pair

Produced by the token package's own `contrastRatio` over the shipped palette
(`bun tooling/apex/contrast-table.ts`, 2026-12-07). Normal text needs 4.5:1; non-text elements that
carry meaning need 3:1. The code plate (`surface-hover`) is gated for every syntax colour: a gate
that checked only the canvas passed a 4.34:1 number colour during the direction study.

### Light, measured

| Role                  | On            | Colours                | Ratio   | Floor |
| --------------------- | ------------- | ---------------------- | ------- | ----- |
| fg-primary            | canvas        | `#161310` on `#F8F5F2` | 17.04:1 | 4.5:1 |
| fg-primary            | surface       | `#161310` on `#FEFBF9` | 17.96:1 | 4.5:1 |
| fg-primary            | surface-hover | `#161310` on `#F0EDEA` | 15.87:1 | 4.5:1 |
| fg-secondary          | canvas        | `#443F39` on `#F8F5F2` | 9.59:1  | 4.5:1 |
| fg-secondary          | surface       | `#443F39` on `#FEFBF9` | 10.11:1 | 4.5:1 |
| fg-muted              | canvas        | `#68625C` on `#F8F5F2` | 5.54:1  | 4.5:1 |
| fg-muted              | surface       | `#68625C` on `#FEFBF9` | 5.84:1  | 4.5:1 |
| fg-muted              | surface-hover | `#68625C` on `#F0EDEA` | 5.16:1  | 4.5:1 |
| fg-on-action          | action        | `#FEFBF9` on `#161310` | 17.96:1 | 4.5:1 |
| danger                | canvas        | `#B42318` on `#F8F5F2` | 6.05:1  | 4.5:1 |
| warning               | canvas        | `#8A6100` on `#F8F5F2` | 5.10:1  | 4.5:1 |
| success               | canvas        | `#0A6B40` on `#F8F5F2` | 6.06:1  | 4.5:1 |
| accent-blue           | canvas        | `#2144C2` on `#F8F5F2` | 7.24:1  | 4.5:1 |
| accent-blue           | surface       | `#2144C2` on `#FEFBF9` | 7.63:1  | 4.5:1 |
| accent-cyan           | canvas        | `#077588` on `#F8F5F2` | 4.95:1  | 4.5:1 |
| accent-cyan           | surface       | `#077588` on `#FEFBF9` | 5.21:1  | 4.5:1 |
| accent-green          | canvas        | `#2E784D` on `#F8F5F2` | 4.94:1  | 4.5:1 |
| accent-green          | surface       | `#2E784D` on `#FEFBF9` | 5.21:1  | 4.5:1 |
| accent-amber          | canvas        | `#906106` on `#F8F5F2` | 4.96:1  | 4.5:1 |
| accent-amber          | surface       | `#906106` on `#FEFBF9` | 5.23:1  | 4.5:1 |
| accent-orange         | canvas        | `#A5542C` on `#F8F5F2` | 4.95:1  | 4.5:1 |
| accent-orange         | surface       | `#A5542C` on `#FEFBF9` | 5.22:1  | 4.5:1 |
| accent-blue           | surface-hover | `#2144C2` on `#F0EDEA` | 6.74:1  | 4.5:1 |
| accent-cyan           | surface-hover | `#077588` on `#F0EDEA` | 4.61:1  | 4.5:1 |
| accent-green          | surface-hover | `#2E784D` on `#F0EDEA` | 4.61:1  | 4.5:1 |
| accent-amber          | surface-hover | `#906106` on `#F0EDEA` | 4.62:1  | 4.5:1 |
| accent-orange         | surface-hover | `#A5542C` on `#F0EDEA` | 4.61:1  | 4.5:1 |
| border-strong         | canvas        | `#8B857F` on `#F8F5F2` | 3.36:1  | 3:1   |
| border-strong         | surface       | `#8B857F` on `#FEFBF9` | 3.54:1  | 3:1   |
| focus-ring            | canvas        | `#2144C2` on `#F8F5F2` | 7.24:1  | 3:1   |
| action                | canvas        | `#161310` on `#F8F5F2` | 17.04:1 | 3:1   |
| accent-blue-graphic   | canvas        | `#5885FE` on `#F8F5F2` | 3.12:1  | 3:1   |
| accent-blue-graphic   | surface       | `#5885FE` on `#FEFBF9` | 3.29:1  | 3:1   |
| accent-cyan-graphic   | canvas        | `#2B98AF` on `#F8F5F2` | 3.11:1  | 3:1   |
| accent-cyan-graphic   | surface       | `#2B98AF` on `#FEFBF9` | 3.28:1  | 3:1   |
| accent-green-graphic  | canvas        | `#529A6E` on `#F8F5F2` | 3.12:1  | 3:1   |
| accent-green-graphic  | surface       | `#529A6E` on `#FEFBF9` | 3.28:1  | 3:1   |
| accent-amber-graphic  | canvas        | `#B48236` on `#F8F5F2` | 3.13:1  | 3:1   |
| accent-amber-graphic  | surface       | `#B48236` on `#FEFBF9` | 3.29:1  | 3:1   |
| accent-orange-graphic | canvas        | `#CB754E` on `#F8F5F2` | 3.12:1  | 3:1   |
| accent-orange-graphic | surface       | `#CB754E` on `#FEFBF9` | 3.29:1  | 3:1   |

### Dark, measured

| Role                  | On            | Colours                | Ratio   | Floor |
| --------------------- | ------------- | ---------------------- | ------- | ----- |
| fg-primary            | canvas        | `#F8F5F2` on `#0E0C09` | 17.98:1 | 4.5:1 |
| fg-primary            | surface       | `#F8F5F2` on `#161310` | 17.04:1 | 4.5:1 |
| fg-primary            | surface-hover | `#F8F5F2` on `#1D1A16` | 15.96:1 | 4.5:1 |
| fg-secondary          | canvas        | `#C1BDB8` on `#0E0C09` | 10.45:1 | 4.5:1 |
| fg-secondary          | surface       | `#C1BDB8` on `#161310` | 9.90:1  | 4.5:1 |
| fg-muted              | canvas        | `#8B857F` on `#0E0C09` | 5.36:1  | 4.5:1 |
| fg-muted              | surface       | `#8B857F` on `#161310` | 5.08:1  | 4.5:1 |
| fg-muted              | surface-hover | `#8B857F` on `#1D1A16` | 4.75:1  | 4.5:1 |
| fg-on-action          | action        | `#161310` on `#F8F5F2` | 17.04:1 | 4.5:1 |
| danger                | canvas        | `#FF9A91` on `#0E0C09` | 9.56:1  | 4.5:1 |
| warning               | canvas        | `#F0C000` on `#0E0C09` | 11.39:1 | 4.5:1 |
| success               | canvas        | `#6EE7A8` on `#0E0C09` | 12.70:1 | 4.5:1 |
| accent-blue           | canvas        | `#96B6FE` on `#0E0C09` | 9.69:1  | 4.5:1 |
| accent-blue           | surface       | `#96B6FE` on `#161310` | 9.18:1  | 4.5:1 |
| accent-cyan           | canvas        | `#1D90A6` on `#0E0C09` | 5.20:1  | 4.5:1 |
| accent-cyan           | surface       | `#1D90A6` on `#161310` | 4.93:1  | 4.5:1 |
| accent-green          | canvas        | `#499265` on `#0E0C09` | 5.19:1  | 4.5:1 |
| accent-green          | surface       | `#499265` on `#161310` | 4.92:1  | 4.5:1 |
| accent-amber          | canvas        | `#AC7B2E` on `#0E0C09` | 5.23:1  | 4.5:1 |
| accent-amber          | surface       | `#AC7B2E` on `#161310` | 4.96:1  | 4.5:1 |
| accent-orange         | canvas        | `#C26E46` on `#0E0C09` | 5.22:1  | 4.5:1 |
| accent-orange         | surface       | `#C26E46` on `#161310` | 4.95:1  | 4.5:1 |
| accent-blue           | surface-hover | `#96B6FE` on `#1D1A16` | 8.60:1  | 4.5:1 |
| accent-cyan           | surface-hover | `#1D90A6` on `#1D1A16` | 4.62:1  | 4.5:1 |
| accent-green          | surface-hover | `#499265` on `#1D1A16` | 4.61:1  | 4.5:1 |
| accent-amber          | surface-hover | `#AC7B2E` on `#1D1A16` | 4.64:1  | 4.5:1 |
| accent-orange         | surface-hover | `#C26E46` on `#1D1A16` | 4.63:1  | 4.5:1 |
| border-strong         | canvas        | `#68625C` on `#0E0C09` | 3.25:1  | 3:1   |
| border-strong         | surface       | `#68625C` on `#161310` | 3.08:1  | 3:1   |
| focus-ring            | canvas        | `#96B6FE` on `#0E0C09` | 9.69:1  | 3:1   |
| action                | canvas        | `#F8F5F2` on `#0E0C09` | 17.98:1 | 3:1   |
| accent-blue-graphic   | canvas        | `#3059D8` on `#0E0C09` | 3.30:1  | 3:1   |
| accent-blue-graphic   | surface       | `#3059D8` on `#161310` | 3.13:1  | 3:1   |
| accent-cyan-graphic   | canvas        | `#066E80` on `#0E0C09` | 3.30:1  | 3:1   |
| accent-cyan-graphic   | surface       | `#066E80` on `#161310` | 3.13:1  | 3:1   |
| accent-green-graphic  | canvas        | `#267147` on `#0E0C09` | 3.29:1  | 3:1   |
| accent-green-graphic  | surface       | `#267147` on `#161310` | 3.12:1  | 3:1   |
| accent-amber-graphic  | canvas        | `#885B02` on `#0E0C09` | 3.30:1  | 3:1   |
| accent-amber-graphic  | surface       | `#885B02` on `#161310` | 3.12:1  | 3:1   |
| accent-orange-graphic | canvas        | `#9D4D24` on `#0E0C09` | 3.27:1  | 3:1   |
| accent-orange-graphic | surface       | `#9D4D24` on `#161310` | 3.10:1  | 3:1   |

## Typography

Geist Sans and Geist Mono, self-hosted, subset, under SIL OFL 1.1, one family for everything:
hierarchy comes from size, weight and tracking, not from a second face. `font-synthesis: none`, with
the single documented exception of `<em>` (Geist ships no italic).

A **type role** is four tokens that always travel together: `--type-<role>-size`, `-line`,
`-track` and `-weight`. Components set a role, never a loose size, and every fluid size
interpolates over the same range, 375 px to 1440 px, landing exactly on both ends (a property test
in `tokens.test.ts` holds that).

| Role       | Size                                                             | Line | Tracking | Weight | Used for                       |
| ---------- | ---------------------------------------------------------------- | ---- | -------- | ------ | ------------------------------ |
| cover      | `clamp(2.5rem, 1.7077rem + 3.3803vw, 4.75rem)`                   | 0.98 | -0.045em | 720    | the front page's lead title    |
| title      | `clamp(2.25rem, 1.5458rem + 3.0047vw, 4.25rem)`                  | 1    | -0.045em | 720    | a page's or article's title    |
| display    | `clamp(1.75rem, 1.3451rem + 1.7277vw, 2.9rem)`                   | 1.08 | -0.038em | 640    | the editor's letter            |
| quote      | `clamp(1.6rem, 1.3183rem + 1.2019vw, 2.4rem)`                    | 1.12 | -0.035em | 660    | the pull quote                 |
| section    | `clamp(1.5rem, 1.368rem + 0.5634vw, 1.875rem)`                   | 1.12 | -0.032em | 680    | an article's section heads     |
| heading    | `clamp(1.25rem, 1.162rem + 0.3756vw, 1.5rem)`                    | 1.2  | -0.025em | 650    | index titles, sub-sections     |
| standfirst | `clamp(1.15rem, 1.0444rem + 0.4507vw, 1.45rem)`                  | 1.45 | -0.008em | 400    | the summary under a title      |
| lede       | 1.375rem                                                         | 1.5  | -0.012em | 400    | an article's opening paragraph |
| reading    | `clamp(1.0625rem, 1.0185rem + 0.1878vw, 1.1875rem)`, 17 to 19 px | 1.7  | -0.003em | 400    | article prose                  |
| body       | 1.0625rem (17 px)                                                | 1.6  | -0.003em | 400    | everything else                |
| ui         | 0.9375rem                                                        | 1.4  | -0.003em | 500    | controls and navigation        |
| caption    | 0.8125rem                                                        | 1.45 | 0.01em   | 400    | bylines, metadata              |
| code       | 0.84rem                                                          | 1.7  | -0.01em  | 400    | code blocks                    |
| label      | 0.75rem                                                          | 1.4  | 0.01em   | 400    | keys, small marks              |

In dark, reading text gets a little more leading and tracking (1.75, +0.004em), because light type
on a dark ground reads denser. The cover objects are Geist at 800 with -0.06em tracking and tabular
figures, sized by their frame (see Layout).

## Geometry

| Scale   | Values                                                                                             |
| ------- | -------------------------------------------------------------------------------------------------- |
| Space   | 4 px base: `0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32` as rem multiples                       |
| Radius  | none 0, inline 3 px, button 0, input 0, plate 4 px, popover 4 px, modal 4 px, card 0, full 9999 px |
| Target  | 44 px minimum interactive size                                                                     |
| Stroke  | icons 1.5                                                                                          |
| Measure | article 58ch, prose 40rem, wide 84rem                                                              |
| Z-index | base 0, sticky 100, popover 200, modal 300, toast 400                                              |

Radius is a role: controls and frames are square, which is the editorial geometry, and a small
radius appears only where something sits on the page as a plate (code, the search dialog, the
account menu) or as a run of code inside a line. Avatars are the one round thing.

## Layout

- **Masthead**, on every page: the nameplate (on the front page it is the `h1`, elsewhere a link
  home), an always-visible search field, Writing and About, the theme switch and the account
  control, over a double rule (3 px over 1 px). Below 900 px the search field and links leave the
  masthead; below 640 px the account goes too, and a five-tab bar at the foot of the screen
  carries Home, Writing, Search, About and the account.
- **Wide shell**: 1230 px of content with 24 px gutters (20 px below 700 px).
- **Front page**: the lead article as a spread (text on five columns, cover object on seven), then
  the index and the editor's letter. The colophon is on About only. On phones the headline comes
  before the object, as on an article.
- **Article**: a cover header (category, title, standfirst, byline, cover object), then three
  columns: contents, the measure, and a facts column. The measure is the middle track, the same
  58ch the shell gives the other prose pages, so every page sets text at one width. Below 1200 px
  the facts column leaves; below 900 px everything is one column and the contents sit above the
  body in a ruled box. Neither change moves the measure.
- **The index**: one component for the front page, the archive and tag pages: the article's key
  number in display type (its place in the archive when it has none), title, description,
  category, date and reading time, newest first. The number carries the cover's identity into
  every list.
- **Cover objects** size against their frame (a size container): the glyph is capped at `92cqw`
  divided by its measured width-to-size ratio, so a wide `4.5:1` and a narrow `8` both fit at
  320 px without a breakpoint per glyph.

## How a control takes a press

Every pressable control paints its surface on a pseudo-element and compresses that, never its own
box. Scaling the control scales its hit area, so the pointer can slide out from under something it
is already holding down. The painted surface moves; the target never does.

The press is not only movement. Movement is what `prefers-reduced-motion` removes, so each control
also changes colour on `:active`, outside any hover query. A reader on a touch device who has asked
for less motion has no hover state and no compression, and the colour is the only feedback left.
`tests/e2e/interaction.spec.ts` asserts both, for the read link, the search field, the navigation
links, the phone tabs and the code copy control.

## Cursors

A cursor is a claim about what an element does, so each is applied from function rather than from
appearance. `pointer` on real controls, `text` on the search field (it opens a text input),
`default` on an anchor with no destination, `not-allowed` when disabled, `progress` when busy, and
the native `text` left alone everywhere it belongs. `grab`, `zoom-in` and the resize cursors are
used nowhere, because nothing here can be dragged, zoomed or resized.

## Cascade layers

```css
@layer tokens, reset, base, layout, components, utilities;
```

Declared in an inline `<style>` before any stylesheet, because layer order is fixed by first
appearance across the whole document. That matters more now that Astro inlines the front page's
own small stylesheet into a `<style>` ahead of the shared `<link>`: without the statement, that
page's `components` layer would register first, become the lowest priority, and lose to the reset.
`tests/e2e/cascade.spec.ts` probes a margin from each page-specific sheet.

## Focus

Focus indicators are never removed. `:focus-visible` draws a 2 px outline in the accent with a 2 px
offset, 7.24:1 on the light canvas and 9.69:1 on the dark. Index rows draw it 4 px out, around the
whole row. Wide tables keep a focusable wrapper so they can be scrolled by keyboard; code blocks no
longer need one, because they wrap ([ADR 0012](../adr/0012-code-wraps-it-does-not-scroll.md)).

## Target size

44 px is the size this product aims for. Every control in the masthead, the tab bar, the front
page, the footer and the tag rows meets it, including both theme-switch segments, which were 40 px
in the first APEX build and are 44 px now. `tests/e2e/interaction.spec.ts` and
`accessibility.spec.ts` measure them.

The code copy control paints at 32 px and carries its 44 px target on a pseudo-element, so the
paint stays small over the code and the target does not.

Measured on 2026-12-07 at 1440 and 390 px on the contrast article, two things stay below 44 px on
purpose. A contents entry is 34 px for a one-line entry, because a list of sections at 44 px a row
puts chrome between the reader and the article; a heading's anchor link is 31 to 39 px, the
height of the heading it sits beside. Both clear the WCAG 2.2 minimum of 24 px by a wide margin:
44 px is this product's target, not the requirement, and the two are not the same number.
