# 0003. Contrast is a build gate, not a review step

Date: 2026-12-05. Status: accepted.

## Context

The directive specified a monochrome palette with exact hex values for both themes. Monochrome design
has a specific hazard: every colour is a grey, so a role that fails contrast looks almost identical to
one that passes. Nobody catches it by eye.

## Decision

Implement WCAG 2.2 relative-luminance math in `packages/design-tokens/src/contrast.ts` and assert
every role pair that carries meaning. 38 unit tests plus 6 fast-check properties. A failure message
names both roles, both hex values and the measured ratio.

## Consequences

It immediately found a real defect. The directive's dark-theme `fg-muted` of `#737373` measures
**4.01:1** against the dark canvas `#101010`, which fails AA for normal text. A derived primitive
`#8F8F8F` replaced it at 5.88:1. Every other specified colour was used verbatim, and the deviation is
recorded in the source, the design system spec and here.

The gate also documents what it does **not** cover. `border` is excluded because a decorative hairline
carries no meaning on its own, and gating it at 3:1 would force a heavier border than the design wants;
the meaningful variant `border-strong` is gated instead, at 3.10:1 light and 4.01:1 dark. Those are the
tightest passing values in the system, which is worth knowing before anyone adjusts a grey.

The fast-check properties proved useful beyond the fixed pairs: they assert symmetry, the bounds of 1
to 21, that identical colours give exactly 1, and that the ratio is monotonic in lightness. A
hand-written table would not have caught an error in the luminance function itself.
