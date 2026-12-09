/**
 * The only file in the design system permitted to contain literal colour
 * values. Everything else refers to semantic tokens built from these.
 */

/**
 * The neutral ramp, tinted warm.
 *
 * A zero-chroma ramp is not neutral, it is absent: it reads as a second,
 * colder palette the design never chose, and pure #FFFFFF and #000000 are the
 * two values a screen can never render as paper or ink. Every step here is
 * warmed toward the red end at a chroma that falls back toward zero as
 * lightness approaches either extreme, so the dark canvas reads as a warm
 * near-black rather than as blue-black.
 *
 * The tonal specification is carried verbatim even though the hex values
 * changed: each step's WCAG relative luminance is held to the grey it
 * replaces, so the hue moved and the value did not, and no contrast ratio in
 * the system moves by more than 0.003. `tokens.test.ts` asserts that property
 * rather than the hex strings, so the ramp can be retuned without anyone
 * having to recheck the contrast table by hand.
 *
 * Step 0 is the one value the gamut will not hold at full luminance: white
 * has nowhere to put chroma. It is placed at the lightest in-gamut tint
 * instead, which costs 0.008 of relative luminance and keeps the light
 * theme's card lift intact.
 */
export const neutral = {
  0: "#FFFEFC",
  25: "#FDF9F7",
  50: "#F8F4F2",
  100: "#E9E4E1",
  400: "#AAA29C",
  450: "#968E88",
  500: "#7B716B",
  600: "#58514C",
  800: "#352F2B",
  850: "#2A2522",
  875: "#241F1C",
  900: "#1B1613",
  950: "#140F0C",
} as const;

/**
 * The grey each neutral step was derived from, kept as the tonal reference
 * the specification named. Only the test reads it: it is what proves the
 * tinted ramp still carries the specified values.
 */
export const neutralTone = {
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
 * Channels for elevation, where a colour is needed with an alpha rather than
 * as a token. A pure-black shadow over a warm canvas reads as a grey smudge
 * instead of as depth, so these carry the ramp's hue too.
 */
export const shade = {
  shadow: "27, 22, 19",
  deepShadow: "11, 7, 5",
  highlight: "255, 250, 247",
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

/**
 * The three stops of the single gradient band that closes every page.
 *
 * Fixed in both themes rather than flipped: the band is the one place the
 * design spends colour, and a dark variant of it would be a different idea
 * rather than the same one at night. Each stop was chosen so the warm
 * near-black sits on it above 4.5:1, which the contrast test asserts; the
 * darkest stop, the orange, measures 6.79:1.
 */
export const beacon = {
  surface: "#EFE1C9",
  /* Fixed with the band: a token that flipped would turn these inside out. */
  ink: "#140F0C",
  onInk: "#FFFEFC",
} as const;

export type AccentHue = "blue" | "cyan" | "green" | "amber" | "orange";

export type NeutralStep = keyof typeof neutral;
