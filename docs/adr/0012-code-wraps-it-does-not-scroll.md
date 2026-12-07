# 0012. Code wraps; it does not scroll

Date: 2026-12-07. Status: accepted.

## Context

Code blocks scrolled horizontally, with edge fades marking the scroll. At 390 px every block on the
contrast article overflowed its box, one by 677 px inside 333 px. At 1440 px in the redesigned
layout, the assertion output and the test template both ran past the measure, so the hidden end of
the line was the measured ratio the article is about. A reader saw a line cut mid-token behind a
fade and had to find a sideways scroll nested in a vertical page.

## Decision

Code wraps at every width: `white-space: pre-wrap` keeps every space and the original indentation,
`overflow-wrap: break-word` breaks a token only if it alone exceeds the line, and each Shiki line
carries a hanging indent, so a continuation reads as a continuation. Each block is set as a numbered
exhibit whose caption names its language, written into the HTML by the rehype plugin so it exists
with scripting off. On phones the block takes the gutters back and runs edge to edge.

## Consequences

`tests/e2e/interaction.spec.ts` asserts that no `pre` on two articles has more than 1 px of hidden
width, at 1440 and at 390. With nothing to scroll, the code blocks lost their keyboard tab stop
(`tabindex="0"` was there to satisfy WCAG 2.1.1 for a scrollable region) and the edge fades and
their scroll timeline were deleted. Wide tables still scroll, keep their focusable wrapper and keep
their fade.

The trade: a wrapped line no longer shows its true length, so the rare sample where line length is
the point (a column-aligned table in a comment, say) reads less faithfully. None of the current
articles has one.
