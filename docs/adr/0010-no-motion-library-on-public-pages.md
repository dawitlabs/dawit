# 0010. No animation library on a public page

Date: 2026-12-07. Status: accepted.

## Context

GSAP with ScrollTrigger and Lenis smooth scrolling were wired into every public page on 2026-12-07,
ahead of the APEX redesign. Measured the same day, they had three costs and no benefit a reader
could name:

- **Content hidden until scrolled.** The scroll reveal set `opacity: 0` on the front page's article
  list and only revealed it on a scroll event, so a full-page capture, a reader arriving by anchor,
  and anything that never scrolls saw an empty section.
- **Blocking time.** Production Lighthouse mobile scored the front page 85 and About 77, with 581 ms
  and 1,042 ms of total blocking time on pages whose own logic is a theme switch.
- **Weight.** About half of the 98.68 kB of public JavaScript.

## Decision

No animation library loads on a public page. Motion is CSS: transitions on tokenised durations and
spring curves rendered as `linear()`, cross-document View Transitions, and one scroll-driven
animation for the reading rule. Script is used for motion only where CSS cannot read the input,
which is one place: the front-page cover turning toward the pointer (`lib/cover-tilt.ts`, under
1 kB, skipped for touch, coarse pointers and reduced motion).

GSAP, Lenis and the other installed libraries stay as dependencies of the `/motion/` lab, which is
unlinked, disallowed in `robots.txt` and budgeted separately.

## Consequences

Public JavaScript is 49.39 kB, down from 98.68 kB (`pnpm size`). Nothing on a public page waits on
a scroll event to become visible. The motion lab's own chunk grew from 6.99 kB to 56.4 kB, because
the libraries it shares with no other page now bundle into it; that number was always the lab's
real cost and is now measured honestly, inside its 60 kB budget.

A future effect that genuinely needs a timeline (a scrubbed explanation inside an article, say) may
load a library on that one page, behind its own budget entry, and must not hide content while it
loads.
