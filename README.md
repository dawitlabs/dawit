# Dawit Worku

A writing site. Measured notes on shipping software, and the things that broke first.

Posts are markdown on disk. There is no database, no admin, and no environment variable to set:
the site reads `src/posts/*.svx` at build time and serves static pages, an RSS feed, a sitemap and
a health check.

## Stack

SvelteKit 3 and Svelte 5 in runes mode, Tailwind v4 with the theme in `src/routes/layout.css`,
mdsvex for the posts, Paraglide for localisation that is wired but unused, Storybook 11, Vitest and
Playwright. Package manager is bun.

## Running it

```sh
bun install
bun run dev        # http://localhost:5173
bun run build      # production build
bun run check      # svelte-check, must report 0 errors
bun run lint       # prettier --check plus eslint, must exit 0
bun run test:unit  # unit and component tests
bun run storybook  # component workshop on :6006
```

Both `check` and `lint` are expected to pass on a clean checkout. If either fails, that is the bug.

## Writing a post

Add `src/posts/<slug>.svx`. The slug becomes the URL at `/p/<slug>`.

```
---
title: What broke
date: '2026-12-04'
tag: deploys
summary: One sentence that carries the finding on its own, because it is the index entry, the lede, the RSS description and the meta description.
---

Opening paragraph. It gets the drop cap.

## A heading

Body.
```

All four frontmatter fields are required. Reading time is not written by hand: it comes from
`@mdsvex/plugin-page-data` as `plugin_data.page.minutes`. The post appears on the index, in
`/rss.xml` and in `/sitemap.xml` with no further wiring, sorted by `date` descending.

Posts must be `.svx`. A file saved as `.md` is served as a plain file and never compiled.

## Documentation

- `docs/architecture.md` is the capability catalogue: what exists, what is partial, what is a
  deliberate gap, and what this blog does not need at its size.
- `docs/decisions.md` records why things are the way they are, with the arithmetic where a number
  decided it.
- `docs/gotchas.md` records traps that cost time once already.
