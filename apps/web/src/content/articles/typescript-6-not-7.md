---
title: "Why this repo pins TypeScript 6 while 7 is the latest release"
description: "The newest TypeScript is a native rewrite with a different version line, and the Astro and Svelte toolchain has not declared support for it. Peer ranges decided this, not preference."
publishedAt: 2026-12-05T10:00:00Z
category: "Tooling"
tags: ["typescript", "astro", "svelte", "dependencies"]
cover:
  glyph: "6"
  ghost: "7"
  label: "A solid 6 in front of an outlined 7: the repository stays on TypeScript 6 while 7 is the latest release"
  callouts:
    - at: [0.36, 0.3]
      to: [0.06, 0.1]
      text: "typescript 6.0.3"
      detail: "pinned"
    - at: [0.72, 0.32]
      to: [0.95, 0.1]
      text: "typescript 7.0.2"
      detail: "latest; peer ranges stop at ^6.0.0"
      hot: true
---

`npm view typescript version` returns `7.0.2`. This repository pins `6.0.3`. That gap is deliberate, and the reasoning is worth writing down because "use the latest" is the default instinct and it is wrong here.

## The toolchain has not opted in

TypeScript is not a dependency you choose alone. Every tool that type-checks your files declares which compiler it supports. Three queries decide the matter:

```bash
for p in @astrojs/svelte @astrojs/check svelte-check; do
  curl -s "https://registry.npmjs.org/${p//\//%2f}/latest" \
    | jq -c '{name, peerDependencies}'
done
```

The declared ranges:

| Package           | Version | `typescript` peer range |
| ----------------- | ------- | ----------------------- |
| `@astrojs/svelte` | 9.1.6   | `^5.3.3 \|\| ^6.0.0`    |
| `@astrojs/check`  | 0.9.12  | `^5.0.0 \|\| ^6.0.0`    |
| `svelte-check`    | 4.7.9   | `^5.0.0 \|\| ^6.0.0`    |

Not one of them accepts a 7.x compiler. Installing TypeScript 7 here means every type-check in the project runs against a compiler its own checker has not been tested with. The failure mode is not a clean error at install time. It is subtle divergence in what gets reported, which is the worst possible property in the tool whose entire job is telling you the truth about your types.

## Pinning is the cheap half

Recording the constraint matters more than the pin itself:

```yaml
# pnpm-workspace.yaml
catalog:
  # TypeScript is pinned to the 6.x line on purpose: @astrojs/svelte and
  # @astrojs/check both declare `typescript: ^5.0.0 || ^6.0.0`, so 7.0.2
  # is outside the supported range.
  typescript: "6.0.3"
```

A pin with no explanation becomes cargo cult within a month. Someone runs an upgrade tool, sees a version behind, bumps it, and the comment is the only thing standing between that person and a quiet regression. A workspace catalog helps here beyond deduplication: the version appears once, so the reasoning has exactly one place to live.

## What this is not

This is not an argument against the native compiler. A Rust or Go rewrite of `tsc` is the single most valuable performance work available to a large TypeScript codebase, and on a two-core laptop I want it badly. It is an argument about sequencing. The compiler is ready before the ecosystem that wraps it, and you adopt it when the wrappers say so, not when the registry does.

The tracked exit condition is specific: when `@astrojs/check` and `svelte-check` publish a peer range including `^7.0.0`, the pin moves and the comment is deleted. Until then 7.x belongs in an isolated experiment that measures the speedup, not in the build that gates commits.

> "Latest" is a fact about a registry. "Supported" is a fact about your dependency graph. Only one of them can break your build.
