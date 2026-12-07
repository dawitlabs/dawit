/**
 * Emits the single stylesheet that carries every design token.
 *
 * Tokens live in a named cascade layer so application and component styles can
 * override them by layer order instead of by selector specificity.
 *
 * Run with: bun run src/build-css.ts
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { dark, elevation, light, type ColorScheme } from "./semantic.js";
import {
  duration,
  easing,
  fontFamily,
  hairline,
  iconSize,
  press,
  fontSize,
  fontWeight,
  letterSpacing,
  lineHeight,
  measure,
  radius,
  space,
  strokeWidth,
  target,
  typeRole,
  zIndex,
} from "./scales.js";

const INDENT = "    ";

function colorVars(scheme: ColorScheme): string {
  return Object.entries(scheme)
    .map(([role, value]) => `${INDENT}--color-${role}: ${value};`)
    .join("\n");
}

function shadowVars(theme: "light" | "dark"): string {
  return Object.entries(elevation[theme])
    .map(([level, value]) => `${INDENT}--shadow-${level}: ${value};`)
    .join("\n");
}

/**
 * Light type on a dark ground optically blooms: the glyphs gain apparent
 * weight, the counters close up and the lines crowd. One type specification
 * cannot serve both themes, so the dark one loosens the body's leading by 0.05
 * and its tracking by 0.01em.
 *
 * Emitted as token overrides rather than as rules on a selector, so every
 * component that already reads `--line-height-body` is compensated without
 * knowing the theme exists. Display and heading tracking is left alone: the
 * tight setting there is the design's signature, and large type blooms least.
 */
const darkTypeCompensation = [
  `${INDENT}--line-height-body: 1.75;`,
  `${INDENT}--letter-spacing-body: 0.007em;`,
  `${INDENT}--letter-spacing-caption: 0.02em;`,
  `${INDENT}--type-reading-line: 1.75;`,
  `${INDENT}--type-reading-track: 0.004em;`,
].join("\n");

/** Type roles flatten to `--type-<role>-size|line|track|weight`, always emitted together. */
function typeRoleVars(): string {
  return Object.entries(typeRole)
    .flatMap(([role, props]) =>
      Object.entries(props).map(([prop, value]) => `${INDENT}--type-${role}-${prop}: ${value};`),
    )
    .join("\n");
}

function scaleVars(prefix: string, record: Record<string, string>): string {
  return Object.entries(record)
    .map(([key, value]) => `${INDENT}--${prefix}-${key}: ${value};`)
    .join("\n");
}

function buildCss(): string {
  const structural = [
    scaleVars("space", space),
    scaleVars("radius", radius),
    scaleVars("font-size", fontSize),
    scaleVars("font-family", fontFamily),
    scaleVars("line-height", lineHeight),
    scaleVars("letter-spacing", letterSpacing),
    scaleVars("font-weight", fontWeight),
    scaleVars("duration", duration),
    scaleVars("easing", easing),
    scaleVars("stroke-width", strokeWidth),
    scaleVars("icon-size", iconSize),
    scaleVars("hairline", hairline),
    scaleVars("press", press),
    scaleVars("measure", measure),
    scaleVars("target", target),
    scaleVars("z", zIndex),
    typeRoleVars(),
  ].join("\n");

  return `/*
 * GENERATED FILE - do not edit.
 * Source: packages/design-tokens/src/*.ts
 * Regenerate with: pnpm --filter @blog/design-tokens build
 */

@layer tokens {
  :root {
    color-scheme: light dark;

${structural}

${colorVars(light)}

${shadowVars("light")}
  }

  :root[data-theme="dark"] {
${colorVars(dark)}

${shadowVars("dark")}

${darkTypeCompensation}
  }

  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
${colorVars(dark)}

${shadowVars("dark")}

${darkTypeCompensation}
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :root {
${Object.keys(duration)
  .map((key) => `${INDENT}  --duration-${key}: 1ms;`)
  .join("\n")}
    }
  }
}
`;
}

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
await mkdir(outDir, { recursive: true });
const outFile = join(outDir, "tokens.css");
await writeFile(outFile, buildCss(), "utf8");
process.stdout.write(`design-tokens: wrote ${outFile}\n`);
