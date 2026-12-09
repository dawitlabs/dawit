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

import { beacon } from "./primitives.js";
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
].join("\n");

/*
 * Dark is the baseline here, so the light theme is what restates the body
 * metrics: dark ink on a light ground does not bloom, so it takes the tighter
 * of the two settings. These are the scale's own values, written out rather
 * than referenced so the two themes can be read side by side.
 */
const lightTypeCompensation = [
  `${INDENT}--line-height-body: ${lineHeight.body};`,
  `${INDENT}--letter-spacing-body: ${letterSpacing.body};`,
  `${INDENT}--letter-spacing-caption: ${letterSpacing.caption};`,
].join("\n");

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
  ].join("\n");

  return `/*
 * GENERATED FILE - do not edit.
 * Source: packages/design-tokens/src/*.ts
 * Regenerate with: pnpm --filter @blog/design-tokens build
 */

@layer tokens {
  /*
   * Dark is the default, not the alternate. The design spends its colour on
   * one gradient band and lets everything else sit on a warm near-black; on
   * paper that band is a decoration, and on the near-black it is the identity.
   * Light remains fully supported, and the theme switch is how a reader gets
   * it. The OS preference deliberately does not flip this one: the near-black
   * is the publication's identity rather than a night mode, so a light-set
   * machine would otherwise never see the design at all. The choice persists
   * once made, which is what keeps that defensible.
   */
  :root {
    color-scheme: dark light;

${structural}

${colorVars(dark)}

${shadowVars("dark")}

${darkTypeCompensation}

${Object.entries(beacon)
  .map(
    ([stop, value]) =>
      `${INDENT}--beacon-${stop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}: ${value};`,
  )
  .join("\n")}
  }

  :root[data-theme="light"] {
    color-scheme: light;

${colorVars(light)}

${shadowVars("light")}

${lightTypeCompensation}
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
