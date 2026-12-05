import { accent, accentGraphic, neutral, status } from "./primitives.js";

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
 * Values marked "directive" come from the supplied specification verbatim.
 * Values marked "derived" fill a role the specification did not name; each is
 * gated by the contrast test rather than chosen by eye.
 */
export const light: ColorScheme = {
  canvas: neutral[25], // directive: #FAFAFA
  surface: neutral[0], // directive: #FFFFFF
  "surface-elevated": neutral[0], // derived: light elevation is shadow, not tint
  "surface-hover": neutral[50], // directive: #F5F5F5
  "fg-primary": neutral[900], // directive: #171717
  "fg-secondary": neutral[600], // directive: #525252
  "fg-muted": neutral[500], // directive: #737373
  "fg-on-action": neutral[0], // directive: #FFFFFF
  border: neutral[100], // directive: #E5E5E5
  "border-strong": neutral[450], // derived: hairline border cannot reach 3:1
  action: neutral[900], // directive: #171717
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
  canvas: neutral[950], // directive: #101010
  surface: neutral[900], // directive: #171717
  "surface-elevated": neutral[875], // directive: #202020
  "surface-hover": neutral[850], // directive: #262626
  "fg-primary": neutral[25], // directive: #FAFAFA
  "fg-secondary": neutral[400], // directive: #A3A3A3
  "fg-muted": neutral[450], // derived: #737373 measures 4.01:1 on #101010
  "fg-on-action": neutral[900], // directive: #171717
  border: neutral[800], // directive: #303030
  "border-strong": neutral[500], // derived
  action: neutral[25], // directive: #FAFAFA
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
 */
export const elevation = {
  light: {
    none: "none",
    sm: "0 1px 2px rgba(23, 23, 23, 0.06), 0 1px 1px rgba(23, 23, 23, 0.04)",
    md: "0 2px 4px rgba(23, 23, 23, 0.05), 0 4px 12px rgba(23, 23, 23, 0.06)",
    lg: "0 8px 24px rgba(23, 23, 23, 0.08), 0 2px 6px rgba(23, 23, 23, 0.05)",
  },
  dark: {
    none: "none",
    sm: "inset 0 1px 0 rgba(250, 250, 250, 0.03)",
    md: "inset 0 1px 0 rgba(250, 250, 250, 0.04), 0 4px 12px rgba(0, 0, 0, 0.5)",
    lg: "inset 0 1px 0 rgba(250, 250, 250, 0.05), 0 12px 32px rgba(0, 0, 0, 0.6)",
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
