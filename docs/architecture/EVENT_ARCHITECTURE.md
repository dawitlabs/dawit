# Event architecture

Nothing here is implemented. It is written before the event rounds because the decisions that are
expensive to reverse are schema ownership, delivery semantics and idempotency, and those are cheaper
to argue about in a document than in a running consumer.

## Delivery semantics, stated precisely

NATS JetStream provides **at-least-once** delivery. This system therefore provides at-least-once
delivery with idempotent consumers, which produces effectively-once _processing_.

It does not provide exactly-once delivery, and no document in this repository will claim it does.
Every consumer must be safe to run twice on the same message, because sooner or later it will be.

## The outbox, and why it is not optional

The alternative to an outbox is publishing to the broker inside the request. That fails in a specific
way: the transaction commits, the publish fails, and the event is lost with no record that it should
have existed. Or the publish succeeds and the transaction rolls back, and consumers act on something
that never happened.

So the event row is written in the same transaction as the domain mutation, and a relay publishes it
afterwards. The cost is latency and a relay to operate; the benefit is that the event and the fact it
describes cannot disagree.

## Diagram 9: Transactional outbox and JetStream delivery

```mermaid
sequenceDiagram
    participant A as API
    participant P as PostgreSQL
    participant R as Outbox relay
    participant J as NATS JetStream
    participant C as Consumer

    A->>P: BEGIN
    A->>P: UPDATE article SET status='published'
    A->>P: INSERT INTO outbox (event, payload, occurred_at)
    A->>P: COMMIT
    Note over P: The event and the state change<br/>commit together or not at all.

    R->>P: claim unpublished outbox rows (FOR UPDATE SKIP LOCKED)
    R->>J: publish with Nats-Msg-Id = outbox row id
    J-->>R: ack
    R->>P: mark published

    J->>C: deliver
    C->>C: has this event id been handled?
    alt already handled
        C-->>J: ack, no side effect
    else new
        C->>C: process
        C->>P: record event id as handled
        C-->>J: ack
    end
    alt consumer fails
        J->>C: redeliver after backoff
        Note over J,C: Retries exhausted go to a<br/>dead-letter stream, never dropped silently.
    end
```

`Nats-Msg-Id` set to the outbox row id gives JetStream's own deduplication window a stable key, and
the consumer-side handled-event table covers the case where the window has passed.

## Event contracts

| Rule            | Decision                                                                                      |
| --------------- | --------------------------------------------------------------------------------------------- |
| Naming          | `dawit.<aggregate>.<event>.v<major>`                                                          |
| Ownership       | Exactly one service may publish a given subject. Consumers never publish it                   |
| Schema          | Declared in `packages/events`, validated on publish and on receive                            |
| Evolution       | Additive changes only within a major. Removing or retyping a field means `v2`                 |
| Versioning      | Both versions run during migration; the old subject is retired only when consumers have moved |
| Payload         | Identifiers and the facts needed to act. Never full article bodies, never personal data       |
| Ordering        | Per-subject only. No consumer may assume global ordering                                      |
| Retry           | Exponential backoff with jitter, bounded attempts, then dead-letter                           |
| Poison messages | Dead-lettered with the failure reason, and alerted on                                         |

The payload rule is a privacy rule as much as a size rule: an event stream is a durable log, so
anything personal in a payload is personal data retained for the stream's lifetime.

## Diagram 8: Article publication workflow

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Draft: autosave creates a revision
    Draft --> Scheduled: schedule(at)
    Scheduled --> Draft: cancel
    Scheduled --> Publishing: Restate timer fires at `at`
    Draft --> Publishing: publish now
    Publishing --> Published: pages built, caches purged, index updated
    Publishing --> Failed: a step exhausted its retries
    Failed --> Publishing: operator retries, workflow resumes
    Published --> Unpublishing: unpublish
    Unpublishing --> Draft: removed from index, pages and feeds
    Published --> Published: edit creates a revision

    note right of Publishing
      Durable: a crash mid-publish resumes
      from the last completed step rather
      than restarting or half-publishing.
    end note
```

Scheduled publishing is the reason durable execution exists in this architecture. A cron job that
fires while the process is down silently misses the window; a durable timer survives the restart.

## Diagram 10: Restate workflow recovery

```mermaid
sequenceDiagram
    participant T as Restate timer
    participant W as Workflow (Round 09)
    participant P as PostgreSQL
    participant B as Build
    participant CDN as CDN
    participant S as Search index

    T->>W: fire scheduled publication
    W->>P: step 1, mark published (journaled)
    W->>B: step 2, rebuild affected pages (journaled)
    Note over W: process is killed here
    W--xW: crash
    W->>W: restart, replay journal
    Note over W: Steps 1 and 2 are not re-executed.<br/>Execution resumes at step 3.
    W->>CDN: step 3, purge by tag
    W->>S: step 4, index the revision
    W-->>T: complete
```

This is the property that gets tested by killing the process mid-workflow in Round 09, rather than
asserted here.

## Diagram 13: Analytics ingestion

```mermaid
flowchart LR
    b["Browser: consent-gated<br/>first-party events"] --> h["Hono ingest endpoint"]
    srv["Backend and edge events"] --> h
    h --> val["Effect validation<br/>typed, versioned, redacted at capture"]
    val --> js["NATS JetStream"]
    js --> batch["Batch writer"]
    batch --> pq["Parquet files"]
    pq --> r2["R2 object storage"]
    r2 --> duck["DuckDB + Arrow"]
    duck --> studio["Analytics studio (Svelte)"]
    js --> qw["Quickwit: operational events"]

    note["Off the article rendering path entirely.<br/>A reader with analytics declined still gets<br/>the full article. No third-party SDK ships<br/>on the public page."]
```

Three constraints are architectural rather than incidental: consent is never a precondition for
reading, redaction happens at capture rather than in the warehouse, and the public reading path has
no analytics dependency at all. Round 01 satisfies the third already, by shipping zero analytics.

## Round 01 status

No broker, no outbox, no consumer and no event schema exists. The static site emits no events. This
document is a contract for Rounds 08, 09 and the intelligence rounds, and its only current value is
that it was written before the code rather than after it.
