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

export type NeutralStep = keyof typeof neutral;
