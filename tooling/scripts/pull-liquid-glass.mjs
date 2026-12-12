#!/usr/bin/env node
/**
 * Vendors the Liquid Glass UI components (MIT, https://liquidglass.onemorethink.dev)
 * into apps/web/src/components/liquid-glass/, from the shadcn registry item that
 * lists every file. It replaces `shadcn add`, which would rewrite this project's
 * config to install them.
 *
 *   node tooling/scripts/pull-liquid-glass.mjs [registry.json]
 *
 * With no argument it fetches the live registry. The folder is deleted and written
 * again, so a rerun leaves exactly what the registry holds plus the patches below.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const REGISTRY = "https://liquidglass.onemorethink.dev/r/liquid-glass.json";
const PREFIX = "components/liquid-glass/";
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const destination = join(root, "apps/web/src/components/liquid-glass");

/*
 * The site's Content-Security-Policy allows a `<style>` element only by the hash
 * of its text, and these components render four of theirs from constants the
 * modules keep private. Exporting them lets /glass/ register those hashes from
 * the same strings at build time.
 *
 * Every file also gets `// @ts-nocheck`. The kit is written for a default
 * strict tsconfig; this repository adds `noUncheckedIndexedAccess` and
 * `exactOptionalPropertyTypes`, under which it reports about 300 errors that
 * are not bugs in it. Its exported types still reach the code that uses it.
 */
const PATCHES = [
  { file: "glass-counter.tsx", from: "\nconst CSS = `", to: "\nexport const CSS = `" },
  { file: "glass-popup.tsx", from: "\nconst CSS = `", to: "\nexport const CSS = `" },
  { file: "glass-search.tsx", from: "\nconst ARRIVE_CSS = `", to: "\nexport const ARRIVE_CSS = `" },
  {
    file: "glass-action-button.tsx",
    from: "\nconst LETTERS_CSS = `",
    to: "\nexport const LETTERS_CSS = `",
  },
  /*
   * The canvas controls (Switch, Checkbox, RangeSlider) paint from this table
   * and cannot read CSS, so it takes the Espresso & Ember values from
   * timeline-tokens.css here. The accent is `--paper-ember` in both themes,
   * the colour `--glass-accent` gives the class names below.
   */
  {
    file: "controls/glass/tokens.ts",
    from: `  light: {
    surface: '#dedfe2',
    track: '#c6c5c9',
    accent: '#3291FF',
    accentDeep: '#02458f',
    frostCenter: '#f9fafc',
    frostEdge: '#e2e4e9',
    text: '#1d1d1f',
    textMuted: '#6e6e75',`,
    to: `  light: {
    surface: '#e5ddd4',
    track: '#cfc4b8',
    accent: '#c2410c',
    accentDeep: '#9a3412',
    frostCenter: '#fffdf9',
    frostEdge: '#ede6de',
    text: '#211a16',
    textMuted: '#706259',`,
  },
  {
    file: "controls/glass/tokens.ts",
    from: `  dark: {
    surface: '#17181c',
    track: '#34353b',
    accent: '#3291FF',
    accentDeep: '#02458f',
    frostCenter: '#2a2c31',
    frostEdge: '#1c1d21',
    text: '#f5f5f7',
    textMuted: '#8d8d95',`,
    to: `  dark: {
    surface: '#1c1917',
    track: '#352d27',
    accent: '#c2410c',
    accentDeep: '#9a3412',
    frostCenter: '#28211d',
    frostEdge: '#1c1917',
    text: '#faf7f2',
    textMuted: '#b5a89d',`,
  },
];

/*
 * Every focus ring and accent fill in the kit's class names is the literal
 * `#3291FF`. Each one is pointed at `--glass-accent`, which
 * timeline-tokens.css sets from the palette; the blue stays as the fallback.
 */
const ACCENT = { from: "[#3291FF]", to: "[color:var(--glass-accent,#3291FF)]" };

const source = process.argv[2];
const registry = source
  ? JSON.parse(await readFile(source, "utf8"))
  : await fetch(REGISTRY).then((response) => {
      if (!response.ok) throw new Error(`${REGISTRY} answered ${response.status}`);
      return response.json();
    });

if (!Array.isArray(registry?.files) || registry.files.length === 0) {
  throw new Error("The registry item lists no files.");
}

const files = registry.files.map((file) => {
  if (typeof file?.target !== "string" || typeof file?.content !== "string") {
    throw new Error(`A registry file has no target or content: ${JSON.stringify(file?.path)}`);
  }
  if (!file.target.startsWith(PREFIX)) throw new Error(`Unexpected target: ${file.target}`);
  const path = normalize(join(destination, file.target.slice(PREFIX.length)));
  // The registry is remote input: refuse a target that climbs out of the folder.
  if (relative(destination, path).startsWith(`..${sep}`)) {
    throw new Error(`Target escapes the folder: ${file.target}`);
  }
  return { name: file.target.slice(PREFIX.length), path, content: file.content };
});

for (const patch of PATCHES) {
  const file = files.find((candidate) => candidate.name === patch.file);
  if (!file) throw new Error(`Patch target missing from the registry: ${patch.file}`);
  const count = file.content.split(patch.from).length - 1;
  if (count !== 1)
    throw new Error(`${patch.file}: expected one ${patch.from.trim()}, found ${count}`);
  file.content = file.content.replace(patch.from, patch.to);
}
let accents = 0;
for (const file of files) {
  accents += file.content.split(ACCENT.from).length - 1;
  file.content = file.content.replaceAll(ACCENT.from, ACCENT.to);
}
if (accents === 0) throw new Error(`No ${ACCENT.from} left to repoint: check the kit's accent.`);
for (const file of files) file.content = `// @ts-nocheck\n${file.content}`;

await rm(destination, { recursive: true, force: true });
for (const file of files) {
  await mkdir(dirname(file.path), { recursive: true });
  await writeFile(file.path, file.content);
}

console.log(
  `Wrote ${files.length} files to ${relative(root, destination)}, ${PATCHES.length} patched, ${accents} accents repointed.`,
);
