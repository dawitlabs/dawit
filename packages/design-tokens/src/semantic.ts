import { accent, accentGraphic, neutral, shade, status } from "./primitives.js";

/**
 * Semantic colour roles. Components reference these names only, so a palette
 * change is a change to this file rather than a search across the codebase.
 */
export type ColorRole =
  | "canvas"
  | "surface"
  | "surface-elevated"
  | "surface-hover"
  | "fg-primary"
  | "fg-secondary"
  | "fg-muted"
  | "fg-on-action"
  | "fg-on-accent"
  | "graphic-shade"
  | "border"
  | "border-strong"
  | "action"
  | "action-hover"
  | "focus-ring"
  | "danger"
  | "warning"
  | "success"
  | "accent-blue"
  | "accent-cyan"
  | "accent-green"
  | "accent-amber"
  | "accent-orange"
  | "accent-blue-graphic"
  | "accent-cyan-graphic"
  | "accent-green-graphic"
  | "accent-amber-graphic"
  | "accent-orange-graphic";

export type ColorScheme = Record<ColorRole, string>;

/**
 * Values marked "specified tone" carry the specification's value verbatim and
 * its hue tinted toward the brand; see `neutral` in primitives.ts for why and
 * for the property that keeps the two interchangeable. Values marked "derived"
 * fill a role the specification did not name; each is gated by the contrast
 * test rather than chosen by eye.
 */
export const light: ColorScheme = {
  canvas: neutral[25], // specified tone #FAFAFA, tinted
  surface: neutral[0], // specified tone #FFFFFF, tinted
  "surface-elevated": neutral[0], // derived: light elevation is shadow, not tint
  "surface-hover": neutral[50], // specified tone #F5F5F5, tinted
  "fg-primary": neutral[900], // specified tone #171717, tinted
  "fg-secondary": neutral[600], // specified tone #525252, tinted
  "fg-muted": neutral[500], // specified tone #737373, tinted
  "fg-on-action": neutral[0], // specified tone #FFFFFF, tinted
  // Fixed in both schemes: see the dark scheme for why.
  "fg-on-accent": neutral[0],
  "graphic-shade": neutral[950],
  border: neutral[100], // specified tone #E5E5E5, tinted
  "border-strong": neutral[450], // derived: hairline border cannot reach 3:1
  action: neutral[900], // specified tone #171717, tinted
  "action-hover": neutral[950], // derived
  "focus-ring": neutral[900], // derived
  danger: status.dangerLight,
  warning: status.warningLight,
  success: status.successLight,
  "accent-blue": accent.blueLight,
  "accent-cyan": accent.cyanLight,
  "accent-green": accent.greenLight,
  "accent-amber": accent.amberLight,
  "accent-orange": accent.orangeLight,
  "accent-blue-graphic": accentGraphic.blueLight,
  "accent-cyan-graphic": accentGraphic.cyanLight,
  "accent-green-graphic": accentGraphic.greenLight,
  "accent-amber-graphic": accentGraphic.amberLight,
  "accent-orange-graphic": accentGraphic.orangeLight,
};

export const dark: ColorScheme = {
  canvas: neutral[950], // specified tone #101010, tinted
  surface: neutral[900], // specified tone #171717, tinted
  "surface-elevated": neutral[875], // specified tone #202020, tinted
  "surface-hover": neutral[850], // specified tone #262626, tinted
  "fg-primary": neutral[25], // specified tone #FAFAFA, tinted
  "fg-secondary": neutral[400], // specified tone #A3A3A3, tinted
  "fg-muted": neutral[450], // derived: the 500 step measures 4.01:1 on the dark canvas
  "fg-on-action": neutral[900], // specified tone #171717, tinted
  /*
   * The only two roles that do not flip with the theme. The illustrations draw
   * a fixed object on a saturated tile: a surface token would turn the mark on
   * that tile near-black in dark mode, and a foreground token would turn its
   * shadow into a highlight. These are the ends of the ramp, pinned.
   */
  "fg-on-accent": neutral[0],
  "graphic-shade": neutral[950],
  border: neutral[800], // specified tone #303030, tinted
  "border-strong": neutral[500], // derived
  action: neutral[25], // specified tone #FAFAFA, tinted
  "action-hover": neutral[0], // derived
  "focus-ring": neutral[25], // derived
  danger: status.dangerDark,
  warning: status.warningDark,
  success: status.successDark,
  "accent-blue": accent.blueDark,
  "accent-cyan": accent.cyanDark,
  "accent-green": accent.greenDark,
  "accent-amber": accent.amberDark,
  "accent-orange": accent.orangeDark,
  "accent-blue-graphic": accentGraphic.blueDark,
  "accent-cyan-graphic": accentGraphic.cyanDark,
  "accent-green-graphic": accentGraphic.greenDark,
  "accent-amber-graphic": accentGraphic.amberDark,
  "accent-orange-graphic": accentGraphic.orangeDark,
};

/**
 * Elevation is theme-dependent by design: light mode uses layered shadow,
 * dark mode uses border plus a restrained inset highlight, because shadow is
 * close to invisible against a near-black canvas.
 *
 * The channels come from `shade` rather than being written out here, so the
 * shadow carries the same hue as the ramp it falls across. A pure-black
 * shadow over a tinted surface is the giveaway that a palette was tinted
 * halfway.
 */
export const elevation = {
  light: {
    none: "none",
    sm: `0 1px 2px rgba(${shade.shadow}, 0.06), 0 1px 1px rgba(${shade.shadow}, 0.04)`,
    md: `0 2px 4px rgba(${shade.shadow}, 0.05), 0 4px 12px rgba(${shade.shadow}, 0.06)`,
    lg: `0 8px 24px rgba(${shade.shadow}, 0.08), 0 2px 6px rgba(${shade.shadow}, 0.05)`,
  },
  dark: {
    none: "none",
    sm: `inset 0 1px 0 rgba(${shade.highlight}, 0.03)`,
    md: `inset 0 1px 0 rgba(${shade.highlight}, 0.04), 0 4px 12px rgba(${shade.deepShadow}, 0.5)`,
    lg: `inset 0 1px 0 rgba(${shade.highlight}, 0.05), 0 12px 32px rgba(${shade.deepShadow}, 0.6)`,
  },
} as const;

/** Text roles that must clear AA against the surfaces they are used on. */
export const textOnSurface: ReadonlyArray<{
  readonly text: ColorRole;
  readonly on: ColorRole;
}> = [
  { text: "fg-primary", on: "canvas" },
  { text: "fg-primary", on: "surface" },
  { text: "fg-primary", on: "surface-hover" },
  { text: "fg-secondary", on: "canvas" },
  { text: "fg-secondary", on: "surface" },
  { text: "fg-muted", on: "canvas" },
  { text: "fg-muted", on: "surface" },
  { text: "fg-on-action", on: "action" },
  { text: "danger", on: "canvas" },
  { text: "warning", on: "canvas" },
  { text: "success", on: "canvas" },
  { text: "accent-blue", on: "canvas" },
  { text: "accent-blue", on: "surface" },
  { text: "accent-cyan", on: "canvas" },
  { text: "accent-cyan", on: "surface" },
  { text: "accent-green", on: "canvas" },
  { text: "accent-green", on: "surface" },
  { text: "accent-amber", on: "canvas" },
  { text: "accent-amber", on: "surface" },
  { text: "accent-orange", on: "canvas" },
  { text: "accent-orange", on: "surface" },
];

/** Non-text roles that must clear 3:1 where they carry meaning. */
export const nonTextOnSurface: ReadonlyArray<{
  readonly element: ColorRole;
  readonly on: ColorRole;
}> = [
  { element: "border-strong", on: "canvas" },
  { element: "border-strong", on: "surface" },
  { element: "focus-ring", on: "canvas" },
  { element: "action", on: "canvas" },
  { element: "accent-blue-graphic", on: "canvas" },
  { element: "accent-blue-graphic", on: "surface" },
  { element: "accent-cyan-graphic", on: "canvas" },
  { element: "accent-cyan-graphic", on: "surface" },
  { element: "accent-green-graphic", on: "canvas" },
  { element: "accent-green-graphic", on: "surface" },
  { element: "accent-amber-graphic", on: "canvas" },
  { element: "accent-amber-graphic", on: "surface" },
  { element: "accent-orange-graphic", on: "canvas" },
  { element: "accent-orange-graphic", on: "surface" },
];
