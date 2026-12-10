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

`#8F8F8F` replaced it at 5.88:1. Every other specified colour went in verbatim.
