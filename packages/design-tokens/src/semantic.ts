import { accent, accentGraphic, neutral, object, shade, status } from "./primitives.js";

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
  | "accent-orange-graphic"
  | "object-face"
  | "object-near"
  | "object-far";

export type ColorScheme = Record<ColorRole, string>;

/**
 * Role assignments for APEX "B refined". Light is uncoated paper and warm-black
 * ink; dark is warm black and paper-white type. Surfaces in light are tinted
 * stock rather than lifted cards: `surface-hover` is the code plate, a shade
 * darker than the page, the way a printed plate sits on paper. `surface` stays
 * the lightest step for the few things that genuinely float, the search
 * dialog and the account menu.
 *
 * The focus ring takes the accent in both themes, so the one colour the
 * interface uses also marks where the keyboard is.
 */
export const light: ColorScheme = {
  canvas: neutral[25], // paper
  surface: neutral[0], // floating: dialogs and menus
  "surface-elevated": neutral[0], // light elevation is shadow, not tint
  "surface-hover": neutral[50], // the code plate and hover wash
  "fg-primary": neutral[900], // ink
  "fg-secondary": neutral[600],
  "fg-muted": neutral[500],
  "fg-on-action": neutral[0],
  // Fixed in both schemes: see the dark scheme for why.
  "fg-on-accent": neutral[0],
  "graphic-shade": neutral[950],
  border: neutral[100], // hairline, decorative
  "border-strong": neutral[450], // control boundaries, gated at 3:1
  action: neutral[900],
  "action-hover": neutral[950],
  "focus-ring": accent.blueLight,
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
  "object-face": object.faceLight,
  "object-near": object.nearLight,
  "object-far": object.farLight,
};

export const dark: ColorScheme = {
  canvas: neutral[950], // warm black
  surface: neutral[900],
  "surface-elevated": neutral[875],
  "surface-hover": neutral[850], // the code plate and hover wash
  "fg-primary": neutral[25], // paper-white type
  "fg-secondary": neutral[400],
  "fg-muted": neutral[450],
  "fg-on-action": neutral[900],
  /*
   * The only two roles that do not flip with the theme: a mark drawn on a
   * fixed tile must not invert with the page around it.
   */
  "fg-on-accent": neutral[0],
  "graphic-shade": neutral[950],
  border: neutral[800],
  "border-strong": neutral[500],
  action: neutral[25],
  "action-hover": neutral[0],
  "focus-ring": accent.blueDark,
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
  "object-face": object.faceDark,
  "object-near": object.nearDark,
  "object-far": object.farDark,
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
  { text: "fg-muted", on: "surface-hover" },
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
  /*
   * The code plate. Syntax colours are drawn here, not on the canvas, and a
   * gate that only checked the canvas missed a 4.34:1 number colour during the
   * direction study.
   */
  { text: "accent-blue", on: "surface-hover" },
  { text: "accent-cyan", on: "surface-hover" },
  { text: "accent-green", on: "surface-hover" },
  { text: "accent-amber", on: "surface-hover" },
  { text: "accent-orange", on: "surface-hover" },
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
