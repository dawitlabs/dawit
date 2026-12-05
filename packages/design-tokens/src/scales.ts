/** Non-colour scales. Every value traces to the directive's geometry spec. */

/** 4px base unit. Keys are multiples of the base, not arbitrary t-shirt sizes. */
export const space = {
  0: "0",
  1: "0.25rem",
  2: "0.5rem",
  3: "0.75rem",
  4: "1rem",
  5: "1.25rem",
  6: "1.5rem",
  8: "2rem",
  10: "2.5rem",
  12: "3rem",
  16: "4rem",
  20: "5rem",
  24: "6rem",
  32: "8rem",
} as const;

export const radius = {
  none: "0",
  button: "6px",
  input: "6px",
  popover: "8px",
  modal: "12px",
  card: "16px",
  full: "9999px",
} as const;

/** Minimum interactive target, per WCAG 2.2 target-size guidance. */
export const target = { min: "44px" } as const;

export const duration = {
  hover: "100ms",
  navigation: "150ms",
  interaction: "200ms",
  dialog: "300ms",
  theme: "450ms",
} as const;

/** A single easing curve keeps motion feeling like one system. */
export const easing = {
  standard: "cubic-bezier(0.33, 1, 0.68, 1)",
} as const;

export const strokeWidth = {
  icon: "1.5",
  iconFine: "1.25",
} as const;

/**
 * Editorial type scale. Display sizes use `clamp()` so headings scale with the
 * viewport without a cascade of breakpoint overrides.
 */
export const fontSize = {
  "display-lg": "clamp(2.25rem, 1.5rem + 3vw, 3.5rem)",
  "display-md": "clamp(1.875rem, 1.4rem + 2vw, 2.5rem)",
  "heading-lg": "clamp(1.5rem, 1.3rem + 0.9vw, 1.875rem)",
  "heading-md": "1.25rem",
  "heading-sm": "1.0625rem",
  body: "1.0625rem",
  "body-lg": "1.1875rem",
  small: "0.9375rem",
  caption: "0.8125rem",
  mono: "0.875rem",
} as const;

export const lineHeight = {
  display: "1.08",
  heading: "1.25",
  body: "1.7",
  tight: "1.4",
} as const;

export const letterSpacing = {
  display: "-0.022em",
  heading: "-0.014em",
  body: "-0.003em",
  caption: "0.01em",
  mono: "-0.01em",
} as const;

export const fontWeight = {
  regular: "400",
  medium: "500",
  semibold: "600",
} as const;

/** Reading measure. 68ch lands near the 680-740px the directive specifies. */
export const measure = { article: "68ch", wide: "76rem", prose: "40rem" } as const;

export const zIndex = {
  base: "0",
  sticky: "100",
  popover: "200",
  modal: "300",
  toast: "400",
} as const;

/**
 * Geist is vendored into apps/web/public/fonts under SIL OFL 1.1. The `geist`
 * npm package declares a peer dependency on `next`, which pulled Next, React
 * and React DOM into the tree for two font files. The stacks end in system
 * fonts so text renders before the webfont arrives rather than flashing
 * invisible.
 */
export const fontFamily = {
  sans: '"Geist Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: '"Geist Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
} as const;
