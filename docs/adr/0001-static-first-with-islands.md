# 0001. Static-first rendering with reactive islands

Date: 2026-12-05. Status: accepted.

## Context

The platform must support comments, reactions, live preview, an authoring studio and an analytics
dashboard. The obvious path is a single server-rendered application for all of it. But the product is
a publication: the overwhelming majority of requests are one reader reading one article, and that
request should not depend on an application server being healthy.

## Decision

Astro with `output: "static"`. Public reading is prerendered HTML. Interactivity is added as islands
that hydrate individually. Interactive surfaces that genuinely need a server get server rendering in
later rounds, without changing how articles are served.

## Consequences

Good: a published article is a file, so reading survives the failure of every service. The measured
result is 15.46 kB of JavaScript on an article page against a 100 kB budget, 8 requests, CLS 0, and
917 words readable with JavaScript disabled.

Bad: personalised content inside an article needs a client request or an edge transform. Preview of
unpublished drafts cannot be static. Both are accepted, because the alternative makes every reader pay
for a minority of requests.

Rejected: a single SSR application, because it couples reading to server health; and full static
generation with no islands, because the theme toggle and the studio genuinely need state.
