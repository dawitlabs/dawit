# 0009. PostgreSQL is the only authoritative store

Date: 2026-12-05. Status: accepted; implemented for Postgres (see the end). Corrected 2026-12-08.

## Context

The architecture names PostgreSQL, Dragonfly, Tantivy, Quickwit, Electric, ClickHouse, DuckDB,
Parquet, R2, Durable Objects, LanceDB and pgvector. Systems like this fail when two stores each
believe they own the same fact.

## Decision

PostgreSQL holds every authoritative fact. Every other store is a projection that must be rebuildable
from it. A projection that cannot be rebuilt is a defect, not a feature.

## Consequences

Each store gets one job, recorded in `docs/architecture/CONTAINER_ARCHITECTURE.md`. Two cases are
called out because they are the tempting ones:

- **Quickwit is not the article index.** It holds operational logs and events. Article search is the
  Tantivy service. Letting both answer "find this article" would create two answers to one question.
- **Dragonfly holds nothing that is not reconstructible.** A cache that becomes the only copy of
  something is a database with no durability guarantees.

Invariants belong in the schema rather than in application code: one reaction per user per article is
a unique constraint, not a check in a handler, because a constraint cannot be bypassed by a second
caller.

Costs accepted: write amplification, projection lag, and the need for a rebuild path per projection.
In exchange, a corrupt search index or a flushed cache is an operational inconvenience rather than
data loss.

## State, 2026-12-08

The first paragraph's rule is in force: Neon Postgres, through Drizzle, holds every reader fact
(accounts, sessions, comments, reactions, saved articles, reading history, moderation history, rate
limits, field-vitals histograms). Articles remain Markdown in the repository, validated at build
time, which is why `article_slug` carries no foreign key and is checked against the published
collection at every write.

None of the projection stores named above exists. Dragonfly, Tantivy, Quickwit, Electric, ClickHouse
and the rest are **deferred** until a measured requirement justifies one (`docs/ROADMAP.md`). Rate
limiting, which Dragonfly was meant to hold, lives in Postgres (`request_quota`, `rate_limit`) with
atomic single-statement accounting; at this traffic that is one indexed upsert per write.

Invariants are in the schema as this ADR asks: one reaction per reader per article per kind (unique
index), bounded comment depth and length (CHECK), and since R01, no visible comment without an
author (`comment_author_present`) and no hard delete of a comment that has replies (RESTRICT).
