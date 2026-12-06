# Round 02E: CSS craftsmanship and micro-interaction engineering

Date: 2026-12-05. Verdict: **the approved homepage composition is unchanged and every one of the
nine gates passes. Nothing is pushed or deployed.**

This round changed no layout, no copy, no artwork and no colour direction. It changed how the
interface answers a pointer, a finger and a keyboard.

## The measurement that set the agenda

`tooling/scripts/interaction-audit.mjs` reads every interactive control in four states (at rest,
hovered, held down, focused) and reports only the properties that differ between them. Run against
the build at commit `889c235`, it said the same thing about all 21 controls:

**the pressed state was byte-identical to the hovered state.** Nothing in the product had any press
feedback at all. On a touch device, where there is no hover to precede it, eleven of those controls
changed nothing whatsoever when tapped.

Four more findings came out of the same pass, each confirmed against the rendered page rather than
read off a stylesheet:

| Finding                                                                   | Evidence                                                                     |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Inline article links had no hover state                                   | colour, decoration colour and underline offset identical at rest and hovered |
| A navigation item with no page lit up like a link                         | the `<span>` took the same background and colour change as the real `<a>`    |
| `.article-row` declared a `background-color` transition no rule ever used | rest and hover both `rgba(0, 0, 0, 0)`                                       |
| Navigation links were 40px tall                                           | against the 44px this product aims for                                       |

The inline-link bug was not a missing rule. `a:hover` is declared in `@layer base` and the prose
link rule in `@layer components`, so the base hover rule could never reach inside an article no
matter how specific it was: layer order decides before specificity does.

## 1. Components refined

Hero primary pill, hero secondary pill, the wordmark, navigation links, the navigation items that
have no page yet, the theme control, the "All writing" link, the lead card, the two small cards,
the archive row, contents links, footer links, inline article links, inline code, code blocks,
wide tables, and two controls that did not exist before: a copy control on each code block and a
permalink on each heading.

Three controls were deliberately left alone. The two pieces of artwork keep their drawn geometry,
which comes from the approved reference, and the `.button` primitive in `interaction.css` is the
Round 02 design-system deliverable and is not rendered by any page yet.

## 2. CSS techniques implemented

**Press compresses a pseudo-element, never the control.** Every pressable control paints its
surface on `::before` and scales that. Scaling the control scales its hit area, so the pointer can
slide out from under something it is already holding down. Asserted by a test that measures the
control's bounding box at rest and while held: it must not move by so much as a tenth of a pixel.

**Press and release run at different speeds.** 80ms down on an ease-out, 180ms back on a real
damped-spring `linear()` curve behind `@supports`. Overshoot on the way down reads as a wobble, so
only the return springs.

**Colour, not only movement, carries the press.** Movement is exactly what `prefers-reduced-motion`
removes. The new gate caught the consequence: on a touch device with reduced motion the pills had
no hover, no compression and therefore no feedback of any kind. Each `:active` state now changes
colour outside any hover query.

**Elevation crossfades a pre-rendered layer.** Cards and pills keep their raised shadow on a second
pseudo-element at `opacity: 0` and fade it in, rather than transitioning `box-shadow`. Measured
below.

**Cards no longer move.** The 2px lift went: it moved the title and description the reader is in
the middle of reading. Depth, border and a 2.5% scale on the decorative artwork carry the hover
instead.

**Hairlines are inset shadows, not borders.** A border holds the box open at full size while the
surface inside it compresses.

**Hover is gated on a real pointer** (`(hover: hover) and (pointer: fine)`) so a tap never leaves a
control stuck looking hovered, and `:active` is gated on nothing, so touch is never the input that
gets told least.

**Scroll-driven affordances, with no scroll listener.** A code block fades the edge it can still
scroll towards, and a wide table does the same through a mask. Both run on scroll-driven animations
with no main-thread work and nothing running at all while the reader is not scrolling that block.
A timeline attached to a container that does not overflow is inactive, so a block that fits shows
no edge without any query asking whether it overflows.

**Registered custom properties** (`@property`) for the two mask lengths, because an unregistered
property is a string to the engine and jumps between values instead of interpolating.

**One underline for every standalone link.** Always declared, starting transparent, so hover fades
it in rather than making it appear, and nothing reflows because a text decoration has no effect on
layout at any colour.

**Cursors applied from function.** `pointer` on real controls, `default` on an anchor with no
destination and on the hero artwork, `not-allowed` when disabled, `progress` when busy. Six roles
are used nowhere and the reason is written down: `grab`, `grabbing`, `zoom-in`, `zoom-out`,
`col-resize` and `row-resize` need draggable things, zoomable media and resizable panes, none of
which exist here. A cursor promising an interaction the page cannot perform is worse than an arrow.

**Radius became a role**, with `inline: 4px` added for runs of code inside a line of prose, which
was the one off-scale value in the UI.

**Icons went onto a scale.** The arrow was `1em`, so it inherited 17px from one label and 15px from
another and matched nothing. Icons are now 16px and 18px, with a half-pixel optical lift, in stable
containers so a state change cannot move the text beside them.

## 3. Before-and-after visual evidence

`docs/evidence/round-02e/`, captured from the built site at 1440x900 and 390x844 in both themes.

- `before/` and `after/`: full-page captures of the home, archive and article pages, the raw
  control audit as `controls.json`, and component crops.
- `after/state-*.png`: 40 captures of ten controls in all four states, which is the only way to
  show a press.
- The homepage composition is unchanged between `before/home-desktop-1440-light.png` and
  `after/home-desktop-1440-light.png`.

## 4. Interaction recordings

`docs/evidence/round-02e/after/recordings/`, 1280x720 webm. Not committed: the repository already
keeps regenerable visual evidence out of history and keeps the measured JSON, and these rebuild
with `node tooling/scripts/interaction-states.mjs docs/evidence/round-02e/after` against a running
preview server.

| File                   | Shows                                                                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hero-buttons.webm`    | hover, press and release on both pills, including three rapid repeats, which is where a transition that restarts from its initial state gives itself away |
| `cards-and-theme.webm` | card elevation with stationary text, then two theme switches                                                                                              |
| `code-copy.webm`       | a real copy, the confirmation, and two more clicks fired immediately after                                                                                |
| `keyboard-path.webm`   | eight tab stops through the header and hero                                                                                                               |

## 5. Accessibility findings

| Finding                                                                     | Resolution                                                 |
| --------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Navigation links were 40px tall                                             | 44px                                                       |
| The wordmark carried a 32px target                                          | 44px, on a pseudo-element, so the header is not padded out |
| Contents links were 19px tall                                               | 37px, see the limitation below                             |
| A `<span>` navigation item took hover styling                               | hover scoped to `a.site-nav__link`                         |
| The archive row's focus ring outlined the title, not the row that activates | ring moved to the row                                      |
| Inline article links had no hover state                                     | fixed, with a regression test                              |
| Reduced motion plus touch left the pills with no feedback                   | `:active` colour outside the hover query                   |
| Artwork text offered an I-beam and a meaningless selection                  | `cursor: default`, `user-select: none`                     |

The copy control announces through a polite live region rather than by icon alone, and its
accessible name tracks its state. Forced colours are handled for the pills, the copy control and
the card elevation, verified by rendering under forced-colours emulation.

axe-core reports 0 violations across all three routes in both themes, unchanged.

## 6. Performance measurements

From `tooling/scripts/interaction-profile.mjs`, Chrome DevTools Protocol counters, 24 hover cycles
per pass on the same page in the same browser. A warm-up pass is measured and discarded, and the
new technique is measured again after the old one so the comparison cannot be an artefact of order.

| Card hover, 24 cycles                          | Style recalculations | Layout operations |
| ---------------------------------------------- | -------------------- | ----------------- |
| Animated `box-shadow` plus 2px lift (previous) | 354 (347.1ms)        | **47** (26.2ms)   |
| Shadow crossfade (this round)                  | 155 (144.0ms)        | **0**             |
| Shadow crossfade, repeated after the previous  | 120 (117.7ms)        | **0**             |

Roughly 60% fewer style recalculations and no layout at all, where the previous implementation
reflowed the page 47 times for 24 hovers.

| Interaction                              | Recalcs       | Layout | Frames over 20ms |
| ---------------------------------------- | ------------- | ------ | ---------------- |
| Pill hover and press, 24 cycles          | 421 (105.7ms) | 0      | 0 of 361         |
| Code block scrolled end to end, 12 times | 12 (1.1ms)    | 0      | 0 of 96          |
| Theme switch, 6 times                    | 87 (690.0ms)  | 29     | 50 of 62         |

The theme switch is a whole-document View Transition and was not touched this round; its cost is
the snapshot, and it is listed so it is not mistaken for something this round introduced.

Honest limits on these numbers: total main-thread task time and worst-frame figures are **not**
comparable between passes, because they include Playwright's own driving of the pointer and vary by
more than the effect on this two-core machine. Recalculation and layout counts are the figures this
round claims.

CLS stays at 0 and the request count is unchanged, from the existing performance gate.

## 7. Bundle-size differences

| Budget                           | Before       | After    | Limit       |
| -------------------------------- | ------------ | -------- | ----------- |
| Article page CSS, gzip           | 5.71 kB      | 6.91 kB  | 30 kB       |
| Homepage additional CSS, gzip    | 3.52 kB      | 4.06 kB  | 8 kB        |
| Article page `_astro/*.js`, gzip | 15.46 kB     | 15.46 kB | 100 kB      |
| Article document, gzip           | not budgeted | 7.33 kB  | 11 kB (new) |

**The JavaScript figure is unchanged for a misleading reason, and that is worth saying plainly.**
Astro inlined the article enhancement script into each article document instead of emitting a file,
so the `_astro/*.js` budget never saw it. The real cost is 2,153 bytes raw and **927 bytes gzipped**
per article page. A fourth budget now covers the article document including its inlined scripts, so
the blind spot cannot hide the next one.

CSS grew by 1.20 kB gzip on the article page and 0.54 kB on the homepage.

## 8. Verification results

`pnpm verify` exits 0. All nine gates: lint, format, typecheck, build, unit tests, size, dependency
boundaries, knip, end-to-end.

- 116 unit and property tests.
- 73 browser assertions across desktop and phone projects, up from 34.
- 0 axe violations on three routes in two themes.

`tests/e2e/interaction.spec.ts` is new: 39 assertions covering press compression, hit-area
stability under press, card text that must not move, the absence of hover on non-links, inline link
hover, scroll-edge behaviour, the copy round trip, repeated clicks, reduced motion, 44px targets,
keyboard focus visibility and the theme icon swap.

**Both central assertions were proven to fail first.** With the press compression removed, the press
test fails with "hero primary pill gave the pointer no press feedback". With the scroll timeline
written in the shorthand form, the scroll-edge test fails. Each file was restored from a copy taken
before the mutation, not from git.

## 9. Remaining limitations

**A Lightning CSS bug silently killed both scroll affordances and nothing caught it.** Written
correctly as two declarations, Lightning CSS folds them into `animation: linear code-edge-start
--code-scroll`. `animation-timeline` is reset by the `animation` shorthand but is not accepted
inside it, so the browser discards the whole declaration. The build succeeded, the rule was present
in the shipped CSS, `CSS.supports()` returned `true`, and the effect never ran. Found by scrolling a
code block and reading the edge opacity, which stayed at 0. Written up in `docs/gotchas.md` with the
measurements, worked around with longhands, and now covered by a test proven to fail against the
shorthand.

**Two mechanisms for one affordance.** Tables are masked directly; code blocks get an overlay in the
surface colour. A mask on a code block would dissolve its own border at the edge. The code block's
overlay therefore depends on the JavaScript that creates the wrapper, so with JavaScript off a code
block scrolls without an edge fade. The code itself is unaffected.

**Contents links are 37px, not 44px.** A seven-entry contents list at 44px a row puts 300px of
chrome between the reader and the article. 37px clears the WCAG 2.2 minimum of 24px by half again.
44px is this product's target, not the requirement.

**`corner-shape` was investigated and not applied.** It is supported in Chromium 159, but the
approved reference draws ordinary circles and rounded rectangles, and a squircle that appears only
in Chromium would make the design browser-dependent for no stated gain.

**`light-dark()` was evaluated and rejected.** It follows `color-scheme`, and this site supports an
explicit `data-theme` override that `color-scheme` alone cannot express. Adopting it would mean
rewriting the token layer for no user-visible change.

**Four named CSS features have no surface to apply them to.** The Popover API and CSS anchor
positioning need an overlay, and this product has no menus, tooltips or dialogs. `field-sizing` and
`interpolate-size` need a form, and this product has none. Section 12's form craftsmanship is
likewise not applicable: there is no input anywhere on the public site. Adding any of them would be
a new feature built to demonstrate a technique.

**The audit instrument changed mid-round.** `textDecorationColor` was added to the recorded
properties after the baseline was captured, so that column exists only in `after/controls.json`. The
inline-link finding does not rest on it: it was confirmed by a dedicated probe reading colour,
decoration colour, line and offset at rest and hovered before any change was made.

**No browser but Chromium was exercised.** Playwright runs one engine here by deliberate choice on a
two-core machine. Firefox and Safari behaviour for scroll-driven animations and `timeline-scope` is
unverified, which is why both are behind `@supports` and degrade to no edge fade.

## 10. Local commits

Listed in the commit log on `round-02-design-engineering`. Nothing was pushed, merged or deployed.
