# APEX accessibility audit

Target: WCAG 2.2 AA. Measured 2026-12-07 on the final build. **Automated checks find a minority of
real barriers** (Deque reports about 57% of issues by count; most WCAG criteria raise no automated
finding at all), so this separates what was measured, what was checked by hand, and what was not
checked. Nothing here claims the site is "fully accessible".

## Measured: every page, both themes

`~/.claude/tools/ui-verify/measure.mjs` through `tooling/apex/capture.sh`: axe-core with the WCAG
2.0/2.1/2.2 A and AA tags at desktop (1440) and phone widths, horizontal overflow at 320, 375, 390,
430, 768, 1024, 1440 and 1920, a keyboard walk recording whether each stop shows a visible focus
indicator, and animations running under `prefers-reduced-motion: reduce`.

| Page          | axe desktop | axe phone | Overflow 320-1920 | Visible focus        | Animations under reduced motion (before) | Lab LCP ms | CLS    |
| ------------- | ----------- | --------- | ----------------- | -------------------- | ---------------------------------------- | ---------- | ------ |
| 404-dark      | 0           | 0         | none              | 16/16 (before 15/15) | 0 (0)                                    | 932        | 0.003  |
| 404-light     | 0           | 0         | none              | 16/16 (before 15/15) | 0 (0)                                    | 740        | 0.003  |
| about-dark    | 0           | 0         | none              | 14/14 (before 14/14) | 0 (0)                                    | 256        | 0      |
| about-light   | 0           | 0         | none              | 14/14 (before 14/14) | 0 (0)                                    | 660        | 0      |
| account-dark  | 0           | 0         | none              | 15/15 (before 15/15) | 0 (0)                                    | 292        | 0      |
| account-light | 0           | 0         | none              | 15/15 (before 15/15) | 0 (0)                                    | 464        | 0.0008 |
| article-dark  | 0           | 0         | none              | 35/35 (before 33/33) | 1 (9)                                    | 568        | 0.003  |
| article-light | 0           | 0         | none              | 35/35 (before 33/33) | 1 (9)                                    | 1380       | 0.0021 |
| home-dark     | 0           | 0         | none              | 18/18 (before 19/19) | 0 (0)                                    | 584        | 0      |
| home-light    | 0           | 0         | none              | 18/18 (before 19/19) | 0 (0)                                    | 240        | 0.0054 |
| privacy-dark  | 0           | 0         | none              | 14/14 (before 14/14) | 0 (0)                                    | 460        | 0      |
| privacy-light | 0           | 0         | none              | 14/14 (before 14/14) | 0 (0)                                    | 720        | 0      |
| tag-dark      | 0           | 0         | none              | 14/14 (before 13/14) | 0 (0)                                    | 252        | 0      |
| tag-light     | 0           | 0         | none              | 14/14 (before 13/14) | 0 (0)                                    | 308        | 0      |
| writing-dark  | 0           | 0         | none              | 16/16 (before 12/15) | 0 (0)                                    | 232        | 0      |
| writing-light | 0           | 0         | none              | 16/16 (before 12/15) | 0 (0)                                    | 380        | 0      |

- **axe: 0 violations** on all 16 page and theme combinations, at both widths.
- **No horizontal overflow** at any width from 320 to 1920 (WCAG 1.4.10 reflow at 320 CSS px).
- **Focus is visible on every stop.** Before APEX, three stops on `/writing/` and one on each tag
  page had no visible indicator.
- **The one animation under reduced motion** is the article's reading rule, a scroll-driven
  indicator that moves only as the reader scrolls, like a scrollbar thumb, and never on its own.
  It was nine on the article before.
- Console errors in the capture are the auth API's rate limit (429) under the capture's own
  request volume, and the 404 page's document returning 404, which is correct.

Contrast is a build gate: every text role is held to 4.5:1 and every meaningful non-text role to
3:1 against each surface it is used on, by `packages/design-tokens` tests over the shipped palette
(80 pairs, all passing; the tightest is `border-strong` on the dark surface at 3.08:1 against
3:1). The full table is in `docs/specifications/DESIGN_SYSTEM.md`.

## Checked by the browser suite

`tests/e2e` on both projects (desktop 1440, phone 390); the last full run passed 171 of 173, and the two failures, press tests reading a transition at a fixed delay, were fixed and then passed 50 of 50 repeats: axe on six routes in both
themes; every interactive control at least 24 px and every masthead, tab-bar and front-page
control at least 44 px; no two controls in a group overlap; heading order has no skipped levels on
any route; the skip link appears on focus; the current page is marked with `aria-current`; with
scripting off the article reads in full and no inert control (search) is offered; the theme switch
states its state with `aria-pressed` and changes segment without travelling under reduced motion;
every press is acknowledged by colour as well as movement.

## Checked by hand during this round

- Target sizes on an article, measured at 1440 and 390: everything meets 44 px except contents
  entries (34 px) and heading anchors (31 to 39 px), both above the 24 px minimum (WCAG 2.5.8); the
  code copy control paints at 32 px over a 44 px target.
- The search field folds to an icon below 900 px and keeps "Search the writing" as its accessible
  name; the key hint is `aria-hidden`.
- Focus is not obscured by sticky UI (2.4.11): the masthead does not stick, and on phones scroll
  padding clears the fixed tab bar, which also returns whenever focus enters it.
- Cover objects are `role="img"` with a text label, and their callout values are repeated as text
  in a legend, so the figure says nothing a reader without sight misses.

## Not checked

- **Screen reader output.** No VoiceOver, NVDA or TalkBack run; Orca was not run either.
- Zoom to 200% and 400% beyond the 320 px reflow check, and the WCAG text-spacing override.
- Real touch devices, Windows High Contrast beyond the forced-colours CSS written for it.
- Signed-in flows (saving, commenting, the account screen) under the new styles, beyond the
  signed-out states captured here.
