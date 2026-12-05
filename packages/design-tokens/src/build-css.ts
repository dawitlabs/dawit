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
  :root {
    color-scheme: light dark;

${structural}

${colorVars(light)}

${shadowVars("light")}
  }

  :root[data-theme="dark"] {
${colorVars(dark)}

${shadowVars("dark")}
  }

  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
${colorVars(dark)}

${shadowVars("dark")}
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
