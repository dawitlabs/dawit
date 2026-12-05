# 0009. PostgreSQL is the only authoritative store

Date: 2026-12-05. Status: accepted, not yet implemented.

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

Not yet implemented. No database exists; the current data layer is Markdown validated by a zod schema
at build time.
