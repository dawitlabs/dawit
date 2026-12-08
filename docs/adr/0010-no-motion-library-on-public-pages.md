# 0010. No animation library on a public page

Date: 2026-12-07. Status: accepted; amended 2026-12-08 (R01, see the end).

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

## Amendment, 2026-12-08 (R01)

The decision was never about bytes, and the amendment makes that explicit. GSAP and Lenis were removed
for the harms they caused: content hidden until a scroll event, and 581 to 1,042 ms of blocking time.
A gzip total measured neither.

- **The rule** becomes: no animation library on a public page **without a demonstrated interaction
  requirement, a measured benefit, and a budget on the one route that uses it**. Nothing on a public
  page may wait on a scroll event or on script to become visible.
- **Budgets are per route class**, measured from what each page actually loads
  (`tooling/checks/route-budgets.mjs`, policy in `docs/specifications/PERFORMANCE_BUDGETS.md`). An
  interactive figure in R02 is charged to the articles that use it, not to every page.
- **The motion lab is no longer in production builds.** `/motion/` and `/studio/` moved to
  `src/labs/` and are routed only for `astro dev` or `BLOG_LABS=1`; `pnpm check:output` fails a build
  that contains them or their libraries. Its separate `size-limit` entries were removed with it: a page
  no reader can reach has no reader budget. The libraries stay as dependencies until Dawit picks one
  in the lab.
