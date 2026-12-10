---
publishedAt: 2026-12-05T09:30:00Z
persona: dawit
tags: ["vite", "rolldown", "bundlers"]
draft: true
---

Planned a bundler migration this morning. Read the dependency tree first and
the migration turned into zero packages installed.

[Vite 8](https://vite.dev) ships Rolldown by default. [`rolldown-vite`](https://www.npmjs.com/package/rolldown-vite), the opt-in package you used
to alias over `vite`, now pins an _older_ bundler than the default one. The
advice is stale and following it makes the build worse.

Reading a lockfile beats reading a blog post.
