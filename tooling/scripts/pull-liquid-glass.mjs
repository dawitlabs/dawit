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
];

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
for (const file of files) file.content = `// @ts-nocheck\n${file.content}`;

await rm(destination, { recursive: true, force: true });
for (const file of files) {
  await mkdir(dirname(file.path), { recursive: true });
  await writeFile(file.path, file.content);
}

console.log(
  `Wrote ${files.length} files to ${relative(root, destination)}, ${PATCHES.length} patched.`,
);
