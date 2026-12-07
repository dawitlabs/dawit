/**
 * The only file in the design system permitted to contain literal colour
 * values. Everything else refers to semantic tokens built from these.
 *
 * The palette is APEX "B refined" (chosen 2026-12-07): uncoated paper and
 * warm-black ink, one ultramarine accent, and ink-and-tone objects. Every value
 * below was derived by `tooling/apex/derive-palette.mjs`, which walks OKLCH
 * lightness and checks each contrast floor, rather than picked by eye.
 */

/**
 * The neutral ramp, tinted warm (OKLCH hue 70).
 *
 * A zero-chroma ramp is not neutral, it is absent: it reads as screen grey,
 * and the brief asks for paper and ink. Chroma sits at 0.004-0.012 and falls
 * back toward zero at both ends, so the lightest step reads as stock rather
 * than cream and the darkest as warm black rather than brown.
 *
 * Each step's WCAG relative luminance is held to the grey in `neutralTone`,
 * so the tint moves hue and never value. `tokens.test.ts` asserts that
 * property rather than the hex strings, which is what lets the ramp be
 * retuned without rechecking the contrast table by hand.
 */
export const neutral = {
  0: "#FEFBF9",
  25: "#F8F5F2",
  50: "#F0EDEA",
  100: "#E2DFDB",
  400: "#C1BDB8",
  450: "#8B857F",
  500: "#68625C",
  600: "#443F39",
  800: "#292622",
  850: "#1D1A16",
  875: "#1A1713",
  900: "#161310",
  950: "#0E0C09",
} as const;

/**
 * The zero-chroma grey at each step's luminance: the tonal reference the
 * ramp is tested against. Only the test reads it.
 */
export const neutralTone = {
  0: "#FBFBFB",
  25: "#F5F5F5",
  50: "#EDEDED",
  100: "#DFDFDF",
  400: "#BEBEBE",
  450: "#868686",
  500: "#636363",
  600: "#404040",
  800: "#262626",
  850: "#1A1A1A",
  875: "#171717",
  900: "#131313",
  950: "#0C0C0C",
} as const;

/**
 * Channels for elevation, where a colour is needed with an alpha rather than
 * as a token. They carry the ramp's warm hue: a pure-black shadow over warm
 * paper reads as a grey smudge instead of as depth.
 */
export const shade = {
  shadow: "22, 19, 16",
  deepShadow: "14, 12, 9",
  highlight: "254, 251, 249",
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
 * Supporting hues.
 *
 * Blue is the one accent the interface uses: riso ultramarine in light
 * (7.3:1 on paper) and periwinkle in dark. It marks the value a piece turns
 * on, links, focus and the current section, and nothing decorative.
 *
 * Cyan, green, amber and orange are for syntax highlighting only. Each was
 * derived at capped chroma to clear 4.6:1 on the canvas, the surface and the
 * code plate (`surface-hover`), because the plate is where they are drawn.
 * `accentGraphic` clears 3:1 for non-text marks.
 */
export const accent = {
  blueLight: "#2144C2",
  blueDark: "#96B6FE",
  cyanLight: "#077588",
  cyanDark: "#1D90A6",
  greenLight: "#2E784D",
  greenDark: "#499265",
  amberLight: "#906106",
  amberDark: "#AC7B2E",
  orangeLight: "#A5542C",
  orangeDark: "#C26E46",
} as const;

export const accentGraphic = {
  blueLight: "#5885FE",
  blueDark: "#3059D8",
  cyanLight: "#2B98AF",
  cyanDark: "#066E80",
  greenLight: "#529A6E",
  greenDark: "#267147",
  amberLight: "#B48236",
  amberDark: "#885B02",
  orangeLight: "#CB754E",
  orangeDark: "#9D4D24",
} as const;

/**
 * The cover objects: an ink face over a tonal extrusion. In light the face is
 * ink and the extrusion fades toward paper; in dark the face is paper and the
 * extrusion falls into the ground. Decoration, so no contrast floor applies,
 * but the face is the text ink in both themes.
 */
export const object = {
  faceLight: "#161310",
  nearLight: "#6C6864",
  farLight: "#CECAC5",
  faceDark: "#F8F5F2",
  nearDark: "#66625E",
  farDark: "#211F1C",
} as const;

export type AccentHue = "blue" | "cyan" | "green" | "amber" | "orange";

export type NeutralStep = keyof typeof neutral;
