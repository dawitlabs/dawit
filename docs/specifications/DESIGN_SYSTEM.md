# Design system specification

Tokens are defined once in TypeScript, verified by tests, and emitted as CSS custom properties. No
component contains a literal colour. `packages/design-tokens/src/primitives.ts` is the only file
permitted to hold a hex value, and `dependency-cruiser` enforces that the package imports nothing
from the workspace, which is what lets it be the base of everything else.

## One documented deviation from the directive

The directive specifies `#737373` as the dark-theme muted foreground. **It measures 4.01:1 against the
dark canvas `#101010`, which fails WCAG AA for normal text (4.5:1).**

Rather than ship it or silently drop the role, a new primitive `neutral[450]` = `#8F8F8F` was derived,
measuring **5.88:1**. Every other colour in the directive is used verbatim. The deviation is recorded
here, in the source comment, and in `docs/adr/0003-contrast-as-a-build-gate.md`.

This is why the contrast gate exists: a palette specified by eye contained one value that fails, and
the only reason it was caught is that a test computes the ratio instead of trusting the spec.

## Measured contrast, every gated pair

Produced by running the project's own `contrastRatio` function on 2026-12-05. Normal text needs
4.5:1; non-text meaningful elements need 3:1.

### Light

| Role pair                   | Colours               | Ratio      | Needs | Result                       |
| --------------------------- | --------------------- | ---------- | ----- | ---------------------------- |
| fg-primary on canvas        | `#171717` / `#FAFAFA` | 17.18:1    | 4.5   | pass                         |
| fg-primary on surface       | `#171717` / `#FFFFFF` | 17.93:1    | 4.5   | pass                         |
| fg-primary on surface-hover | `#171717` / `#F5F5F5` | 16.44:1    | 4.5   | pass                         |
| fg-secondary on canvas      | `#525252` / `#FAFAFA` | 7.49:1     | 4.5   | pass                         |
| fg-secondary on surface     | `#525252` / `#FFFFFF` | 7.81:1     | 4.5   | pass                         |
| fg-muted on canvas          | `#737373` / `#FAFAFA` | **4.54:1** | 4.5   | pass, tightest in the system |
| fg-muted on surface         | `#737373` / `#FFFFFF` | 4.74:1     | 4.5   | pass                         |
| fg-on-action on action      | `#FFFFFF` / `#171717` | 17.93:1    | 4.5   | pass                         |
| danger on canvas            | `#B42318` / `#FAFAFA` | 6.30:1     | 4.5   | pass                         |
| warning on canvas           | `#8A6100` / `#FAFAFA` | 5.31:1     | 4.5   | pass                         |
| success on canvas           | `#0A6B40` / `#FAFAFA` | 6.31:1     | 4.5   | pass                         |
| border-strong on canvas     | `#8F8F8F` / `#FAFAFA` | **3.10:1** | 3.0   | pass                         |
| border-strong on surface    | `#8F8F8F` / `#FFFFFF` | 3.23:1     | 3.0   | pass                         |
| focus-ring on canvas        | `#171717` / `#FAFAFA` | 17.18:1    | 3.0   | pass                         |
| action on canvas            | `#171717` / `#FAFAFA` | 17.18:1    | 3.0   | pass                         |

### Dark

| Role pair                   | Colours               | Ratio   | Needs | Result              |
| --------------------------- | --------------------- | ------- | ----- | ------------------- |
| fg-primary on canvas        | `#FAFAFA` / `#101010` | 18.23:1 | 4.5   | pass                |
| fg-primary on surface       | `#FAFAFA` / `#171717` | 17.18:1 | 4.5   | pass                |
| fg-primary on surface-hover | `#FAFAFA` / `#262626` | 14.50:1 | 4.5   | pass                |
| fg-secondary on canvas      | `#A3A3A3` / `#101010` | 7.54:1  | 4.5   | pass                |
| fg-secondary on surface     | `#A3A3A3` / `#171717` | 7.11:1  | 4.5   | pass                |
| fg-muted on canvas          | `#8F8F8F` / `#101010` | 5.88:1  | 4.5   | pass, derived value |
| fg-muted on surface         | `#8F8F8F` / `#171717` | 5.54:1  | 4.5   | pass                |
| fg-on-action on action      | `#171717` / `#FAFAFA` | 17.18:1 | 4.5   | pass                |
| danger on canvas            | `#FF9A91` / `#101010` | 9.32:1  | 4.5   | pass                |
| warning on canvas           | `#F0C000` / `#101010` | 11.10:1 | 4.5   | pass                |
| success on canvas           | `#6EE7A8` / `#101010` | 12.38:1 | 4.5   | pass                |
| border-strong on canvas     | `#737373` / `#101010` | 4.01:1  | 3.0   | pass                |
| border-strong on surface    | `#737373` / `#171717` | 3.78:1  | 3.0   | pass                |
| focus-ring on canvas        | `#FAFAFA` / `#101010` | 18.23:1 | 3.0   | pass                |
| action on canvas            | `#FAFAFA` / `#101010` | 18.23:1 | 3.0   | pass                |

30 pairs, 0 failures. 38 unit tests plus 6 fast-check properties enforce this, and a failure message
names both roles, both hex values and the measured ratio, so a regression says what broke rather than
that something broke.

Two roles are deliberately excluded from the text gate. `border` (`#E5E5E5` light, `#303030` dark) is
a decorative hairline that carries no meaning on its own, and `surface-elevated` in light mode equals
`surface` because light elevation is expressed with shadow rather than tint. Gating a decorative
hairline at 3:1 would force a heavier border than the design wants, so the meaningful variant
`border-strong` exists and is gated instead.

## Geometry

| Scale   | Values                                                                      |
| ------- | --------------------------------------------------------------------------- |
| Space   | 4px base: `0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32` as rem multiples |
| Radius  | button 6px, input 6px, popover 8px, modal 12px, card 16px, full 9999px      |
| Target  | 44px minimum interactive size                                               |
| Stroke  | icon 1.5, fine 1.25                                                         |
| Measure | article 68ch, prose 40rem, wide 76rem                                       |
| Z-index | base 0, sticky 100, popover 200, modal 300, toast 400                       |

Space keys are multiples of the base unit, not t-shirt sizes, so `space-6` is unambiguously 24px and
nobody has to remember whether `lg` is bigger than `xl`.

## Typography

Geist Sans and Geist Mono, self-hosted and variable, vendored under SIL OFL 1.1.

| Role       | Size                                      | Line height | Tracking |
| ---------- | ----------------------------------------- | ----------- | -------- |
| display-lg | `clamp(2.25rem, 1.5rem + 3vw, 3.5rem)`    | 1.08        | -0.022em |
| display-md | `clamp(1.875rem, 1.4rem + 2vw, 2.5rem)`   | 1.08        | -0.022em |
| heading-lg | `clamp(1.5rem, 1.3rem + 0.9vw, 1.875rem)` | 1.25        | -0.014em |
| heading-md | 1.25rem                                   | 1.25        | -0.014em |
| body       | 1.0625rem (17px)                          | 1.7         | -0.003em |
| body-lg    | 1.1875rem                                 | 1.7         | -0.003em |
| small      | 0.9375rem                                 | 1.4         | -0.003em |
| caption    | 0.8125rem                                 | 1.4         | 0.01em   |
| mono       | 0.875rem                                  | 1.4         | -0.01em  |

Display sizes use `clamp()` so headings scale with the viewport without a cascade of breakpoint
overrides. Body is 17px rather than 16px because the measure is wide and the type is for reading.

Negative tracking tightens as size increases, which is what keeps large text from looking loose. Only
font files that are actually used are loaded: two files, 128 KB total, both preloaded, `font-display:
swap` so text paints in a fallback rather than flashing invisible.

## Motion

| Token       | Duration | Used for                  |
| ----------- | -------- | ------------------------- |
| hover       | 100ms    | hover and active feedback |
| navigation  | 150ms    | link and nav transitions  |
| interaction | 200ms    | expand, collapse, reveal  |
| dialog      | 300ms    | modal and drawer          |
| theme       | 450ms    | theme crossfade           |

One easing curve, `cubic-bezier(0.33, 1, 0.68, 1)`, for everything. A single curve is what makes
motion read as one system rather than a collection of animations.

`prefers-reduced-motion: reduce` sets **every** duration token to `1ms` at the token layer, so motion
is removed system-wide by one media query rather than by remembering to guard each animation. The
theme toggle's View Transition is additionally guarded in JavaScript, because a view transition is not
a CSS duration and would otherwise survive the token override.

## Cascade layers

```css
@layer tokens, reset, base, layout, components, utilities;
```

Declared before any import, so order is explicit rather than dependent on import order. Layers mean a
utility beats a component without `!important` and without specificity escalation, and a token can be
overridden by anything downstream.

## Focus

Focus indicators are never removed. `:focus-visible` draws a 2px `focus-ring` outline with a 2px
offset, measured at 17.18:1 light and 18.23:1 dark. Scrollable regions, which WCAG 2.1.1 requires to
be keyboard reachable, get `tabindex="0"` from a rehype plugin and a visible ring, so a code block or
wide table can be scrolled without a mouse.

## What Round 02 adds

Directive 5's scope: a dedicated design-system package with the full button primitive matrix, the
complete component state matrices, the `/studio/design-lab`, browser-support assessments for each
native CSS feature, and `docs/design/`. None of that exists yet, and the roadmap schedules it rather
than this document implying it.
