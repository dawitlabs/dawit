---
publishedAt: 2026-12-05T12:30:00Z
persona: dawit
tags: ["accessibility", "design-systems", "testing"]
draft: true
---

Wrote the contrast gate expecting it to pass on the first run and sit there as
insurance. It failed immediately.

The dark theme's muted foreground was specified as `#737373` against a
`#101010` canvas. That measures **4.01:1**, which is under [AA for normal text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
Nobody would have caught it by eye, because in a monochrome palette a grey
that fails looks almost exactly like a grey that passes.

<div class="MediaScroller">
<overscroll-effect></overscroll-effect>
<svg viewBox="0 0 160 120" role="img" aria-label="The rejected grey, #737373, at 4.01 to 1.">
  <rect width="160" height="120" fill="#101010"/>
  <rect x="20" y="20" width="120" height="50" rx="8" fill="#737373"/>
  <text x="80" y="92" fill="#737373" font-family="monospace" font-size="12" text-anchor="middle">#737373</text>
  <text x="80" y="110" fill="#8F8F8F" font-family="monospace" font-size="11" text-anchor="middle">4.01:1 fails</text>
</svg>
<svg viewBox="0 0 160 120" role="img" aria-label="The replacement grey, #8F8F8F, at 5.88 to 1.">
  <rect width="160" height="120" fill="#101010"/>
  <rect x="20" y="20" width="120" height="50" rx="8" fill="#8F8F8F"/>
  <text x="80" y="92" fill="#8F8F8F" font-family="monospace" font-size="12" text-anchor="middle">#8F8F8F</text>
  <text x="80" y="110" fill="#8F8F8F" font-family="monospace" font-size="11" text-anchor="middle">5.88:1 passes</text>
</svg>
<overscroll-effect></overscroll-effect>
</div>

`#8F8F8F` replaced it at 5.88:1. Every other specified colour went in verbatim.
