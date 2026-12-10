---
publishedAt: 2026-12-05T10:30:00Z
persona: dawit
tags: ["typescript", "dependencies", "astro"]
draft: true
---

`npm view typescript version` says `7.0.2`. This repo pins `6.0.3`.

TypeScript 7 is the native rewrite, on its own version line. The [Astro](https://astro.build) and
[Svelte](https://svelte.dev) toolchain has not declared support for it yet, so the peer ranges
decided this, not taste. "Use the latest" is the default instinct and it is
the wrong one here.
