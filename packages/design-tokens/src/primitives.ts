/**
 * The only file in the design system permitted to contain literal colour
 * values. Everything else refers to semantic tokens built from these.
 */

export const neutral = {
  0: "#FFFFFF",
  25: "#FAFAFA",
  50: "#F5F5F5",
  100: "#E5E5E5",
  400: "#A3A3A3",
  450: "#8F8F8F",
  500: "#737373",
  600: "#525252",
  800: "#303030",
  850: "#262626",
  875: "#202020",
  900: "#171717",
  950: "#101010",
} as const;

/**
 * Semantic status hues, desaturated so they read as information inside a
 * monochrome identity rather than as decoration. Each is verified against its
 * own surface by the contrast test rather than chosen by eye.
 */
export const status = {
  dangerLight: "#B42318",
  dangerDark: "#FF9A91",
  warningLight: "#8A6100",
  warningDark: "#F0C000",
  successLight: "#0A6B40",
  successDark: "#6EE7A8",
} as const;

/**
 * Supporting hues. The interface foundation stays neutral; these carry
 * content: technical illustrations, data series, category marks, syntax and
 * tints. No purple, and chroma is capped at 0.13 in OKLCH so they read as
 * technical rather than saturated.
 *
 * Each value was derived by walking lightness in OKLCH until the colour just
 * cleared its contrast floor at the highest chroma still inside sRGB, rather
 * than being picked by eye. `accent` clears 4.5:1 against both canvas and
 * surface and is the only set allowed behind text. `accentGraphic` clears
 * 3:1, the floor for non-text, and is for fills, strokes and series marks.
 * The contrast test re-derives both and fails if either drifts.
 */
export const accent = {
  blueLight: "#3175BC",
  blueDark: "#3F83CB",
  cyanLight: "#067E93",
  cyanDark: "#158CA2",
  greenLight: "#0D844C",
  greenDark: "#269258",
  amberLight: "#996A06",
  amberDark: "#AA7705",
  orangeLight: "#B25A27",
  orangeDark: "#C16836",
} as const;

export const accentGraphic = {
  blueLight: "#5094DD",
  blueDark: "#2066AC",
  cyanLight: "#179EB7",
  cyanDark: "#0A6E80",
  greenLight: "#3CA368",
  greenDark: "#037441",
  amberLight: "#BD871C",
  amberDark: "#855C01",
  orangeLight: "#D37947",
  orangeDark: "#A14B14",
} as const;

export type AccentHue = "blue" | "cyan" | "green" | "amber" | "orange";

export type NeutralStep = keyof typeof neutral;
