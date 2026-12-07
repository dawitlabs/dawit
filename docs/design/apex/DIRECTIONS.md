# APEX: three directions

All three render the same real content (three published articles, the author's verbatim intro, the
colophon). Mockups: `docs/design/apex/directions/{a,b,c}/{home,article}.html`; gallery:
`docs/design/apex/directions/index.html`. Evidence: `docs/design/apex/evidence/directions/`.

## What the history rules out

- Round 02: "generic dark documentation theme: no distinctive identity, no editorial
  sophistication, no visual richness."
- Round 02B, all three rejected in one round: each used charts of the article's own data as
  artwork, with monospace uppercase labels and numbered entries.
- Round 02D (live today, approved by image): a SaaS look with glass 3D tiles, periwinkle gradient
  washes, a browser mockup, pill buttons and rounded cards. APEX rules all of that out, while the
  approved image's strongest element, a distinctive object per article, is kept as a requirement.
- The skill's AI clusters: cream + serif display + terracotta; near-black + one acid-green or
  vermilion accent; ALL-CAPS eyebrows on every heading; one accent word per headline.

## A. "Sheet" (Swiss Engineering)

1. **Idea.** The publication as an engineering drawing set: reproducible engineering notes,
   presented in the visual language of engineering documentation.
2. **Palette.** Light: vellum `oklch(.968 .007 85)`, graphite `oklch(.22 .012 255)`, muted
   `oklch(.52 .01 255)` (5.0:1), non-photo blue `oklch(.74 .085 225)` for construction lines only.
   Dark "blackline": `oklch(.175 .012 250)`, bone `oklch(.93 .008 85)`, muted `oklch(.66 .008 85)` (6.1:1).
3. **Type.** Geist 560-600 display at -0.04em; Geist Mono for dimensions, balloons, title blocks.
4. **Layout.** Visible 12-column grid with registration marks; fixed sheet-index rail; asymmetric
   4/8 and 7/5 splits; the footer is a title block; square corners throughout.
5. **Shape and depth.** Radius 0; hairlines are structure; no shadows; depth only in the drawings.
6. **Motion.** Drawings draw on once (stroke-dashoffset); rail marker slides; index hover swaps the
   preview drawing. Reduced motion: drawings appear complete.
7. **Risk.** Austere, close in spirit to rejected 02B-A; each new article needs a bespoke drawing.

## B. "Issue" (Digital Editorial)

1. **Idea.** An engineering magazine printed in one spot ink. Each cover is a real 3D object: the
   number the piece turns on (Vite 8, TypeScript 6 against 7, 4.5:1).
2. **Palette.** Light: uncoated stock `oklch(.972 .009 80)`, warm black `oklch(.19 .014 60)`, muted
   `oklch(.5 .01 60)` (5.5:1), riso ultramarine `oklch(.45 .2 266)`. Dark "night edition": ink blue
   `oklch(.17 .022 266)`, paper white, periwinkle spot `oklch(.74 .13 266)`.
3. **Type.** Geist 720 headlines at -0.045em; reading text 19px/1.7; a large lede paragraph.
   One family only.
4. **Layout.** Masthead with a double rule; cover spread; contents spread with weighted pieces;
   editor's letter; masthead box for the colophon. Article: cover, contents rail, 64ch measure, aside.
5. **Shape and depth.** Square corners except code plates (4px); depth only in the cover objects and
   their floor shadow; a fixed static paper grain.
6. **Motion.** The cover object turns toward the pointer on a spring and settles back on leave;
   underline indicators; an ink wipe on the primary link. Reduced motion: objects stay still.
7. **Risk.** Extruded type must be exact or it reads as WordArt; choosing each piece's glyph is an
   editorial decision per article; 3D layers have a paint cost.

## C. "Bench" (Experimental Laboratory)

1. **Idea.** The site as a working instrument: a status line frames every page, ⌘K is the front
   door, and each article is an experiment with a live 1-bit dithered specimen.
2. **Palette.** Dark first "darkroom" `oklch(.155 .006 70)`, ink `oklch(.93 .01 85)`, muted
   `oklch(.64 .01 85)` (5.6:1), safelight amber `oklch(.8 .14 72)` for live state only. Light "lab
   notebook" `oklch(.975 .005 95)` on an 8px graph grid.
3. **Type.** Geist Mono for every label and control; Geist 480-520 for headlines and reading.
4. **Layout.** Status line; experiment log beside a specimen bench; procedure rail on articles.
5. **Shape and depth.** 4px radii; 1px lines; no shadows.
6. **Motion.** The specimen relights with the pointer (canvas, rAF-throttled); log selection swaps
   the bench; the palette opens instantly. Reduced motion: static specimens.
7. **Risk.** Most JavaScript per page; mono chrome can tip into a hacker cliché; canvas art needs an
   accessible text equivalent; weakest for long reading.

## Evaluation

### Measured (after two refinement rounds, `evidence/directions/`)

Every page of every direction, light and dark, at 320-1920 px: **0 axe violations, no horizontal
overflow, every keyboard stop with a visible focus indicator, nothing animating under reduced
motion.** Lab CLS and LCP are not comparable across directions: the mockups inject content by
script, and the production build renders on the server. The two console errors per page are
axe-core's own stylesheet fetch, which Chromium blocks over `file://`.

Defects found and fixed between rounds, all by measurement rather than by eye:

| Direction | Defect                                                                 | Fix                                                        |
| --------- | ---------------------------------------------------------------------- | ---------------------------------------------------------- |
| A         | `dt`/`dd` outside a `dl` in the footer; a `span` inside the sheet `ol` | real `dl`; marker moved outside the list                   |
| A         | leader labels collided; dimension line drawn at an arbitrary angle     | numbered balloons, dimensions parallel to an iso axis      |
| A         | drawing labels ~5 px on a phone                                        | parts list under each drawing below 900 px                 |
| A         | number-literal syntax colour 4.34:1 on the code plate                  | darkened to clear 4.5:1                                    |
| B         | `rolldown-vite` broke at its hyphen                                    | non-breaking hyphen inside titles                          |
| B         | article grid widened by its longest code line (overflow 320-1440)      | `min-width: 0` on grid children                            |
| B         | cover glyph 329 px wide at 320                                         | frame is a size container; glyph capped at `92cqw / ratio` |
| B         | article headline inherited 1.6 leading                                 | its own headline metrics                                   |
| B         | piece shadows spilled out of their frames                              | frame clips; shadow moved inside                           |
| C         | a muted accent word in the headline (a listed AI tell)                 | uniform headline                                           |
| C         | dither drew light as ink, so the sphere was its own negative on paper  | coverage follows shadow on a light ground                  |
| C         | specimen colour parsed from an `oklch()` string as if it were `rgb()`  | colour read back through a canvas                          |
| all       | scrollable code blocks not keyboard-reachable                          | `tabindex="0"`, as production already does                 |

### Judged (builder's scores, written before the independent review)

| Criterion (weight)                       | A Sheet | B Issue | C Bench |
| ---------------------------------------- | ------- | ------- | ------- |
| Readability (25)                         | 19      | 23      | 18      |
| Originality and identity (20)            | 15      | 18      | 18      |
| Accessibility (15)                       | 13      | 13      | 11      |
| Responsiveness (10)                      | 8       | 9       | 8       |
| Performance as built for production (15) | 14      | 12      | 10      |
| Maintainability (15)                     | 9       | 13      | 10      |
| **Total**                                | **78**  | **88**  | **75**  |

### Independent review

See `review/REVIEW_RESULT.md` (labels P=C, Q=A, R=B).
