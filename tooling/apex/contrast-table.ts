/*
 * Prints every gated contrast pair as Markdown, computed by the design-token
 * package's own contrastRatio over the shipped palette.
 * Run: bun tooling/apex/contrast-table.ts
 */
import {
  contrastRatio,
  dark,
  light,
  nonTextOnSurface,
  textOnSurface,
  type ColorScheme,
} from "../../packages/design-tokens/src/index.js";

function table(name: string, scheme: ColorScheme): string {
  const rows = [
    ...textOnSurface.map(({ text, on }) => ({ role: text, on, floor: 4.5 })),
    ...nonTextOnSurface.map(({ element, on }) => ({ role: element, on, floor: 3 })),
  ].map(({ role, on, floor }) => {
    const ratio = contrastRatio(scheme[role], scheme[on]);
    return `| ${role} | ${on} | \`${scheme[role]}\` on \`${scheme[on]}\` | ${ratio.toFixed(2)}:1 | ${floor}:1 |`;
  });
  return [
    `### ${name}`,
    "",
    "| Role | On | Colours | Ratio | Floor |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    "",
  ].join("\n");
}

console.log(table("Light", light));
console.log(table("Dark", dark));
