---
title: "Vite 8 ships Rolldown, so rolldown-vite is now a downgrade"
description: "Reading a dependency tree before installing it turned a planned bundler migration into zero packages, and showed that the opt-in path now pins an older bundler than the default one."
publishedAt: 2026-12-05T09:00:00Z
category: "Build infrastructure"
tags: ["vite", "rolldown", "bundlers", "dependencies"]
featured: true
cover:
  glyph: "8"
  label: "The numeral 8, for Vite 8, with callouts for the Rolldown version each install path brings"
  callouts:
    - at: [0.56, 0.22]
      to: [0.84, 0.12]
      text: "vite 8.4.1"
      detail: "bundles rolldown 1.3.4"
    - at: [0.62, 0.72]
      to: [0.86, 0.86]
      text: "rolldown-vite 7.3.1"
      detail: "pins rolldown 1.0.0-beta.53"
      hot: true
---

Rolldown is the Rust bundler intended to replace both esbuild and Rollup inside Vite. For a long stretch the way to try it was `rolldown-vite`, a drop-in package you aliased over `vite`. That advice is now stale, and following it makes your build worse.

## What the registry actually says

Before installing anything I read the dependency metadata rather than the guidance written around it. Two queries settle the question:

```bash
# What does Vite 8 itself depend on?
curl -s https://registry.npmjs.org/vite/8.4.1 \
  | jq '.dependencies | {rolldown, lightningcss}'

# And what does the opt-in package pin?
curl -s https://registry.npmjs.org/rolldown-vite/7.3.1 \
  | jq '.dependencies | {rolldown, lightningcss}'
```

The answers are not close:

| Package               | Rolldown        | Lightning CSS |
| --------------------- | --------------- | ------------- |
| `vite@8.4.1`          | `~1.3.4`        | `^1.33.0`     |
| `rolldown-vite@7.3.1` | `1.0.0-beta.53` | `^1.30.2`     |

Vite 8 depends on a stable Rolldown 1.3.x directly. The opt-in package still pins a beta from the 1.0.0 line. Aliasing `vite` to `rolldown-vite` today does not get you Rolldown sooner. It pins you to an older prerelease Rolldown and an older Lightning CSS, and it adds an alias every tool in the chain has to understand.

## The transitive consequence

This matters beyond the bundler itself, because frameworks pin Vite. Astro 7.4.14 declares:

```json
{
  "dependencies": {
    "vite": "^8.4.0",
    "rolldown": "~1.3.4"
  }
}
```

An Astro 7 project is therefore already a Rolldown project. There is nothing to install and nothing to enable. I confirmed the binaries land on disk rather than trusting the manifest:

```bash
du -sh node_modules/.pnpm/@rolldown+binding-linux-x64-*
# 22M  @rolldown+binding-linux-x64-gnu@1.3.4
# 22M  @rolldown+binding-linux-x64-musl@1.3.4
```

Both the glibc and musl bindings ship, which is 44 MB of native binary for a machine that will only ever load one of them. That is the current cost of native tooling in a JavaScript dependency tree, and it is worth knowing before sizing disk for a build container.

## Lightning CSS arrives the same way

Lightning CSS is also a direct dependency of `vite@8.4.1`, so selecting it is configuration rather than installation:

```ts
export default defineConfig({
  vite: {
    css: {
      transformer: "lightningcss",
      lightningcss: {
        // Firefox gained native CSS nesting in 117, so targeting 113 makes
        // Lightning CSS compile nesting away and emit a flat fallback
        // instead of shipping syntax that browser cannot parse.
        targets: { chrome: 111 << 16, firefox: 113 << 16 },
      },
    },
    build: { cssMinify: "lightningcss" },
  },
});
```

The target encoding is the part worth remembering: Lightning CSS packs a browser version into an integer as `(major << 16) | (minor << 8)`. Set the targets too new and it stops downlevelling, quietly shipping modern syntax to browsers that cannot read it.[^1]

## The general lesson

The useful habit here is not about bundlers. It is that a dependency's own manifest is cheap to read and authoritative, while the guidance written around it decays. Two `curl` calls cost about a second and changed the plan from "install and alias three packages" to "write six lines of config".

> A package's `dependencies` field is the only statement about its dependencies that cannot be out of date.

The corollary is less comfortable. Anything you remember about a fast-moving tool is a snapshot of a version that may no longer exist.

[^1]: Targets resolve at build time, so a stale target list fails quietly. There is no runtime error, only a stylesheet that some browsers skip.
