# 0002. pnpm workspace with a version catalog

Date: 2026-12-05. Status: accepted.

## Context

The architecture spans a web app, an API, an edge worker, a Rust search service and several shared
packages. With around 225 technologies in scope, the same dependency will appear in several packages
and will drift between them.

## Decision

pnpm 10 workspaces with `catalog:`. Every shared version is declared once in `pnpm-workspace.yaml`
and referenced as `catalog:` by each package. `auto-install-peers=false`.

## Consequences

Good: a version bump is one line. Two packages cannot disagree about Astro's version, and a review
sees "catalog:" rather than a number that must be cross-checked.

`auto-install-peers=false` was not a style choice. With it enabled, the `geist` font package's peer
dependency on `next` silently installed Next 16.5.0, React and React DOM, for two font files. Peers
must now be declared deliberately.

Bad: `catalog:` is pnpm-specific, so moving package manager would mean rewriting every reference. Knip
initially reported seven catalog entries as unused, which was correct: they were pins for packages
nothing imported yet. They were removed. A catalog invites pinning things ahead of need.

Turborepo is deliberately deferred. With two packages, `pnpm -r` is sufficient, and a task graph for
two nodes is complexity bought ahead of the problem.
