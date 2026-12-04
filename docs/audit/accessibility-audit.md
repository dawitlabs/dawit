# Accessibility audit

Round 00, 2026-12-04. WCAG 2.2 Level AA. Chrome 143 against production.

## Headline: Lighthouse says 100 and the site still fails WCAG 2.2 AA

```
Lighthouse mobile, /p/never-move-a-virtualenv
Accessibility    100
Best Practices   100
SEO              100
Agentic Browsing 100
46 audits passed, 0 failed
```

Report: `docs/audit/evidence/lighthouse-article-mobile.html`.

That 100 is real and it is incomplete. Lighthouse's axe ruleset **does not test 2.5.8 Target Size
(Minimum)**, a WCAG 2.2 success criterion, and the site fails it in three places. A perfect
automated score is not a compliance claim, and this audit does not report it as one.

## Contrast, verified computationally on the live page

The recent `--color-ink-faint` change was checked by rendering each colour through the browser's
own colour engine (canvas compositing), not by reading the CSS. An earlier attempt was wrong:
Chrome returns computed `color` in `oklch()` form, so a naive regex read `0.19 0 0` as RGB and
produced a ratio of 1 for everything. Redone with canvas, which also performs the alpha
compositing the same way the compositor does.

Paper: `oklch(0.986 0 0)` → `#fafafa`.

| Role                  | Declared                | Effective | Ratio    | Needs   | Result |
| --------------------- | ----------------------- | --------- | -------- | ------- | ------ |
| Category label, 11px  | `oklch(0.19 0 0 / 0.6)` | `#707070` | **4.74** | 4.5     | pass   |
| Post metadata, 12.5px | `oklch(0.19 0 0 / 0.6)` | `#707070` | **4.74** | 4.5     | pass   |
| Section mark, 20px    | `oklch(0.19 0 0 / 0.6)` | `#707070` | 4.74     | 4.5     | pass   |
| Lede, 21px            | `oklch(0.19 0 0 / 0.7)` | `#595959` | 6.71     | 4.5     | pass   |
| Body and headings     | `oklch(0.19 0 0)`       | `#141414` | 17.65    | 4.5 / 3 | pass   |
| Copy button           | `rgb(0,0,0)`            | `#000000` | 20.12    | 4.5     | pass   |

**All 13 distinct text roles pass AA.** The darkening from alpha 0.45 to 0.6 is confirmed in
production: metadata that measured 2.97:1 before now measures 4.74:1.

Two caveats worth keeping:

- **The margin is thin.** 4.74 against a 4.5 requirement is 5% of headroom. Any future lightening
  of the ink or darkening of the paper breaks it. The minimum passing alpha is 0.59.
- Nothing reaches AAA (7:1) except body text. Not required at AA, but the faint roles cannot be
  lightened again.

Visual confirmation: `home-1440.png` and `article-1440.png` show the darker metadata in place. It
reads as grey against the paper, not as black, so the design intent survived the fix.

## P1: three standalone links fail 2.5.8 Target Size

Measured from live bounding boxes. The minimum is 24 by 24 CSS pixels.

| Link                        | Size           | Context            | Result   |
| --------------------------- | -------------- | ------------------ | -------- |
| `Dawit Worku` (header home) | 90 x **19**    | standalone         | **fail** |
| `About` (footer)            | 35 x **19**    | standalone         | **fail** |
| `RSS` (footer)              | 24 x **19**    | standalone         | **fail** |
| `Follow by RSS` (index)     | 83 x **15**    | standalone         | **fail** |
| Copy button                 | 49 x 31        | control            | pass     |
| Heading anchors             | up to 337 x 27 | in heading         | pass     |
| Body links                  | under 24 tall  | **inline in text** | exempt   |

The exception in 2.5.8 covers links inline within a sentence, which is why the body links are
exempt and listed as such rather than quietly dropped. The four above are not in a sentence: they
are navigation and standalone, so the exception does not apply.

Fix: vertical padding on the header and footer link rules to bring the hit box to 24px. It does not
change the type or the layout, because the padding grows the box, not the text.

## Structure

| Check                        | Result                                        |
| ---------------------------- | --------------------------------------------- |
| Heading order                | `H1` → `H2` → `H3` x4, no skipped levels      |
| `<main>`                     | 1                                             |
| `<header>`                   | 1                                             |
| `<footer>`                   | 1                                             |
| **`<nav>`**                  | **0**                                         |
| Skip link                    | **absent**                                    |
| `lang` attribute             | present on `<html>`                           |
| Images without `alt`         | 0 of 0 (there are no images)                  |
| Form controls without labels | 0 of 0 (there are no forms)                   |
| Focus indicator              | `2px solid` at `3px` offset, `:focus-visible` |
| Keyboard traps               | none                                          |
| Reflow at 320px              | passes, no horizontal scroll                  |

### P3: no `<nav>` landmark

The header's home link and the footer's three links are in plain `div`s. Screen reader users get no
navigation landmark to jump to. Low impact at this size, trivial to fix.

### P3: no skip link

2.4.1 Bypass Blocks is Level A. The mitigating fact is that there is exactly one link before the
main content, so there is almost nothing to bypass. Still a standard item and cheap to add.

### P3: no `prefers-reduced-motion` block

Zero rules reference it. Nothing currently animates, so there is nothing to suppress. It becomes a
real failure the moment the directive's motion system lands, so it belongs in the same round as any
animation work.

## Not verified

- **No screen reader was run.** Structure was read from the DOM. NVDA, JAWS and VoiceOver behaviour
  is unverified, and the DOM being correct does not guarantee a good announcement.
- `forced-colors` / Windows High Contrast was not tested.
- Zoom to 400% was not tested directly, though the 320px reflow pass is the usual proxy.
- Only Chrome. Focus ring rendering differs in Safari.
