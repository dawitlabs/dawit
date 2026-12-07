# 0011. A cover object is content, declared in frontmatter and drawn in CSS

Date: 2026-12-07. Status: accepted.

## Context

The APEX direction chosen by sight on 2026-12-07 gives every article a cover object: the number the
piece turns on, drawn as an ink object with numbered callouts. During the direction study a callout
on one candidate said `#737373 on #FAFAFA 4.74:1`. The pair measures 4.54:1, and the article states
neither figure. Artwork that quotes values is a claim about the article, and it was wrong.

## Decision

- The object is **declared in the article's frontmatter** (`cover.glyph`, optional `small` and
  `ghost`, a text `label`, up to three `callouts`) and validated by the content schema at build
  time. Every callout value must be quoted from the article's own text; the accent is reserved for
  the callout marked `hot`, the value the piece turns on.
- An article with no headline number omits `cover` and gets its ordinal ("03"). Nothing is
  invented to fill the space.
- It is **drawn by CSS with no JavaScript**. The extrusion is 26 empty spans that `cover.css` gives
  depth by position and fills from a `--glyph` custom property; callout lines are an SVG in
  percentage space and the balloons are positioned HTML, so nothing measures the frame at runtime.
  Because the glyph is written into a CSS string, the schema limits it to letters, digits and a few
  marks.
- The frame is a size container. The glyph is capped at `92cqw` divided by its measured
  width-to-size ratio, so a wide `4.5:1` and a narrow `8` both fit at 320 px with no breakpoint per
  glyph. The ratio comes from advance widths measured in the browser, not estimated: the estimated
  table let the 404 page's `404` overrun its frame.

## Consequences

The object costs about 0.4 kB of the gzipped article document, which is why that budget moved from
11 kB to 12 kB (measured 11.19 kB). A screen reader hears the `label`, and the callout values are
in the legend as text, so the figure says nothing a reader without sight misses. Writing a new
article now includes choosing its number; the fallback means it is never required.
