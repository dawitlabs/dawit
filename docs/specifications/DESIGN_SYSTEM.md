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

| Scale   | Values                                                                             |
| ------- | ---------------------------------------------------------------------------------- |
| Space   | 4px base: `0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32` as rem multiples        |
| Radius  | inline 4px, button 6px, input 6px, popover 8px, modal 12px, card 16px, full 9999px |
| Target  | 44px minimum interactive size                                                      |
| Stroke  | icon 1.5, fine 1.25                                                                |
| Measure | article 68ch, prose 40rem, wide 76rem                                              |
| Z-index | base 0, sticky 100, popover 200, modal 300, toast 400                              |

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

## Radius is a role

A component picks the role that describes what it is, not a number that happens to look right, so
two unrelated components never share a value by coincidence and "what a card looks like" cannot
leak into "what a button looks like". `inline` is the smallest role and exists for runs of code set
inside a line of prose, which need a corner that reads at 4px of height.

The two pieces of artwork are the documented exception. Their internal radii are drawn geometry
rather than control geometry, taken from the approved reference, and are not expressed as roles.

## Motion

| Token       | Duration | Used for                                       |
| ----------- | -------- | ---------------------------------------------- |
| press       | 80ms     | a control acknowledging the pointer going down |
| release     | 180ms    | the same control coming back up                |
| hover       | 100ms    | the pointer arriving                           |
| hover-out   | 160ms    | the pointer leaving                            |
| icon        | 150ms    | arrows, chevrons, glyph swaps                  |
| navigation  | 150ms    | link and nav transitions                       |
| interaction | 200ms    | expand, collapse, reveal, card elevation       |
| confirm     | 200ms    | an action reporting that it succeeded          |
| enter       | 220ms    | something arriving on screen                   |
| exit        | 140ms    | something leaving it                           |
| dialog      | 300ms    | modal and drawer                               |
| theme       | 450ms    | theme crossfade                                |

Durations come in pairs that are deliberately unequal. A control has to acknowledge a press almost
immediately or it feels laggy, while nobody is waiting on the release, so press is 80ms against
release at 180ms and hover is 100ms against hover-out at 160ms. Equal durations in both directions
are the commonest reason a button feels cheap.

`cubic-bezier(0.33, 1, 0.68, 1)` carries ordinary state changes. Releases spring, using real
damped-spring solutions rendered as `linear()` by `tooling/motion/spring.py`, so a spring runs as
an ordinary interruptible CSS transition; presses do not, because overshoot on the way down reads
as a wobble rather than as quality. Every `linear()` use site is paired with an `@supports` test.

## How a control takes a press

Every pressable control in the product paints its surface on a pseudo-element and compresses that,
never its own box. Scaling the control scales its hit area, so the pointer can slide out from under
something it is already holding down. The painted surface moves; the target never does.

The press is not only movement. Movement is what `prefers-reduced-motion` removes, so each control
also changes colour on `:active`, outside any hover query. A reader on a touch device who has asked
for less motion has no hover state and no compression, and the colour is the only feedback left.
`tests/e2e/interaction.spec.ts` asserts exactly that, and found the case where it was missing.

Elevation changes by cross-fading a shadow layer that already exists rather than by transitioning
`box-shadow`, which re-rasterises a blurred region on every frame. Card hover changes depth and
border only: the card does not rise, because rising moves the title and description the reader is
in the middle of reading.

## Cursors

A cursor is a claim about what an element does, so each is applied from function rather than from
appearance. `pointer` on real controls, `default` on an anchor with no destination and on the
artwork, `not-allowed` when disabled, `progress` when busy, and the native `text` left alone
everywhere it belongs.

Six roles are deliberately used nowhere. `grab` and `grabbing` need something draggable, `zoom-in`
and `zoom-out` need zoomable media, and `col-resize` and `row-resize` need a resizable pane. None
of those exist in this product, and a cursor that promises an interaction the page cannot perform
is worse than the default arrow.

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

## Target size

44px is the size this product aims for, and it is met by every control in the chrome and the hero.
Two of them reach it through a pseudo-element rather than through their own box, because the
approved design draws a 36px circular control and a 32px wordmark and padding the header out to fit
would change the composition: the paint stays as drawn and the target sits under it.

One place does not reach 44px and says so. A contents entry is 37px, because a seven-entry list at
44px a row puts 300px of chrome between the reader and the article. That clears the WCAG 2.2
minimum of 24px by half again; 44px is this product's target, not the requirement, and the two are
not the same number.

## What Round 02 adds

Directive 5's scope: a dedicated design-system package with the full button primitive matrix, the
complete component state matrices, the `/studio/design-lab`, browser-support assessments for each
native CSS feature, and `docs/design/`. None of that exists yet, and the roadmap schedules it rather
than this document implying it.
