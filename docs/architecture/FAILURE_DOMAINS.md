# Failure domains

The architecture's central claim is that reading survives almost any failure. This document states
which failures affect what, so the claim can be tested rather than asserted.

## Diagram 18: Failure domains

```mermaid
flowchart TB
    subgraph d0["Domain 0: static reading path"]
        s0["CDN + prerendered HTML + CSS + fonts"]
    end
    subgraph d1["Domain 1: interactive community"]
        s1["API, PostgreSQL, Electric, OpenFGA"]
    end
    subgraph d2["Domain 2: asynchronous work"]
        s2["NATS, Restate, outbox relay"]
    end
    subgraph d3["Domain 3: derived read models"]
        s3["Tantivy search, Dragonfly cache"]
    end
    subgraph d4["Domain 4: analytics and intelligence"]
        s4["Ingest, Parquet, R2, DuckDB, Quickwit"]
    end
    subgraph d5["Domain 5: AI subsystem"]
        s5["Inference, embeddings, retrieval, evaluation"]
    end

    d1 -.->|degrades| d0
    d2 -.->|delays| d1
    d3 -.->|degrades| d1
    d4 -.->|no effect| d0
    d5 -.->|no effect| d0

    note["Dependency direction is the design:<br/>failures move inward and stop at domain 0."]
```

## Blast radius

| Failure                 | Reading                    | Comments and reactions         | Publishing                             | Search                           | Analytics   |
| ----------------------- | -------------------------- | ------------------------------ | -------------------------------------- | -------------------------------- | ----------- |
| PostgreSQL down         | unaffected (cached)        | unavailable, surfaced clearly  | blocked                                | stale results still served       | queued      |
| NATS down               | unaffected                 | unaffected                     | publishes, side effects delayed        | stale                            | queued      |
| Restate down            | unaffected                 | unaffected                     | scheduled publishing delayed, not lost | stale                            | unaffected  |
| Tantivy service down    | unaffected                 | unaffected                     | unaffected                             | degrades to PostgreSQL full-text | unaffected  |
| Dragonfly down          | unaffected                 | slower                         | slower                                 | slower                           | unaffected  |
| OpenFGA down            | unaffected                 | unavailable: fail closed       | blocked                                | unaffected                       | unaffected  |
| Electric down           | unaffected                 | falls back to request/response | unaffected                             | unaffected                       | unaffected  |
| Analytics pipeline down | unaffected                 | unaffected                     | unaffected                             | unaffected                       | gap in data |
| AI subsystem down       | unaffected                 | unaffected                     | unaffected                             | keyword search only              | unaffected  |
| CDN down                | origin serves static files | unaffected                     | unaffected                             | unaffected                       | unaffected  |

OpenFGA fails **closed**. An authorization service that cannot answer must deny, because the
alternative is an outage that grants access.

## Round 01 reality

There is exactly one failure domain today, and it is domain 0. The site is static files: if the host
serves bytes, the site works. There is nothing to degrade.

This is the strongest the resilience story will ever be, and the point of recording it now is that
every later round should be measured against it. Each new service is a potential way to break reading,
and the test in Round 18 is not whether the services recover but whether a cached article is still
served while they are down.

## Tests that must exist

Named now so they are not improvised later. Each kills something and asserts reading survives:

- PostgreSQL stopped: a cached article returns 200 with full content.
- NATS stopped: a publish succeeds; the event is delivered after the broker returns.
- Restate killed mid-publication: the workflow resumes without duplicating side effects.
- Search service stopped: the search page degrades with a clear message, not a 500.
- Duplicate event delivered twice: one side effect.
- Upload interrupted at 50%: resumes and completes.
- Dragonfly flushed: correct responses, no stale or null-cached values.
- Expired or forged sync token: rejected before any row leaves the database.
