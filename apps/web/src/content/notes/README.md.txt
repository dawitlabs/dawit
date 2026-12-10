Notes are short posts that render in full inside the homepage feed.

Frontmatter:

  publishedAt: 2026-12-10T09:00:00Z   required, ISO 8601
  persona: dawit                      required, an id from src/data/personas.ts
  tags: ["css", "astro"]              optional, drives the topic rail
  draft: true                         optional, hidden from production builds
  link: https://example.com/thing     optional, what the permalink points at

The body is markdown and has no title: the body is the whole post. Give it a
title and it should be an article in src/content/articles instead.

Every note committed so far is a draft. Each one restates a decision already
recorded in docs/adr, so the design could be judged against real text rather
than lorem; they are not published copy. Rewrite them in your own words or
delete them before dropping `draft: true`.
