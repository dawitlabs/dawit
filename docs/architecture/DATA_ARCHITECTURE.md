# Data architecture

PostgreSQL is the only authoritative store. Everything else is a projection that can be rebuilt from
it. Where a projection cannot be rebuilt, that is a design defect, not a feature.

Round 01 has no database. The content collection is the current data layer: Markdown files validated
by a zod schema at build time. That schema is the first instance of the rule this document exists to
enforce, which is that data is validated once at its boundary and trusted thereafter.

## What exists today

```ts
// apps/web/src/content.config.ts
schema: z.object({
  title: z.string().min(1).max(120),
  description: z.string().min(1).max(300),
  publishedAt: z.coerce.date(),
  updatedAt: z.coerce.date().optional(),
  category: z.string().min(1),
  tags: z.array(z.string().min(1)).default([]),
  draft: z.boolean().default(false),
  featured: z.boolean().default(false),
});
```

Two deliberate decisions are visible here:

- **Drafts cannot leak.** `publishedArticles()` filters `draft` in production builds and shows drafts
  only in development. An unpublished article is absent from the static output entirely, so there is
  no route to leave unprotected.
- **Reading time is derived, not stored.** It was originally a frontmatter field, and two of three
  articles disagreed with their own word count. Computing it from the body removed the ability to be
  wrong rather than correcting three numbers.

## Planned invariants

These belong in the schema, not in application code, because an invariant enforced in one caller is
an invariant waiting to be bypassed:

| Invariant                                     | Mechanism                                                   | Round |
| --------------------------------------------- | ----------------------------------------------------------- | ----- |
| One reaction per user per article             | `UNIQUE (user_id, article_id, kind)`                        | 07    |
| Comment depth is bounded                      | `CHECK` on a materialised depth column                      | 07    |
| A published article has a published timestamp | `CHECK (status <> 'published' OR published_at IS NOT NULL)` | 04    |
| Slugs are unique among published articles     | partial unique index                                        | 04    |
| Outbox events are delivered at least once     | outbox row written in the same transaction as the mutation  | 08    |
| Repeated requests are idempotent              | `idempotency_key` unique per actor                          | 07    |
| Pagination is stable under insertion          | cursor on `(published_at, id)`, never `OFFSET`              | 06    |

## Diagram 7: Electric synchronization

```mermaid
sequenceDiagram
    participant C as Client (TanStack DB)
    participant A as API (Hono + Effect)
    participant F as OpenFGA
    participant E as Electric
    participant P as PostgreSQL

    C->>A: request a shape (bookmarks for me)
    A->>F: may this subject read this shape?
    F-->>A: allow, with a filter predicate
    A-->>C: signed shape token, scoped to the subject
    C->>E: subscribe with the token
    E->>E: validate token, apply the predicate
    E->>P: logical replication
    P-->>E: change stream
    E-->>C: initial snapshot, then deltas
    Note over A,E: The client never names its own filter.<br/>An unrestricted sync endpoint is the<br/>whole risk here and is why the token<br/>is minted server-side.
```

The failure this prevents is the one the directive calls out directly: never expose unrestricted
database synchronization. The client receives a token describing what it may see; it cannot widen it.

## Diagram 6: Optimistic reaction mutation

```mermaid
sequenceDiagram
    participant U as Reader
    participant S as Svelte island
    participant D as TanStack DB (local)
    participant A as API
    participant P as PostgreSQL

    U->>S: click like
    S->>D: optimistic insert, idempotency key K
    D-->>U: UI updates immediately
    D->>A: POST /reactions {articleId, kind, key: K}
    A->>P: INSERT ... ON CONFLICT (user, article, kind) DO NOTHING
    alt accepted
        P-->>A: inserted
        A-->>D: confirmed state
        D-->>U: optimistic value replaced by server value
    else duplicate
        P-->>A: no row inserted
        A-->>D: existing state (still liked)
        D-->>U: converges, no double count
    end
    alt request fails
        A--xD: error
        D-->>U: rollback, surfaced error
    end
    Note over P: Zero duplicate reactions is a<br/>database constraint, not retry logic.
```

A success state is never shown because the user clicked. The optimistic value is a local prediction
that is replaced by what the server confirms, and the unique constraint is what makes the prediction
safe to make.

## Diagram 15: Cache invalidation

```mermaid
flowchart LR
    pub["Publish or update"] --> tx["Transaction:<br/>write article + outbox row"]
    tx --> nats["NATS JetStream"]
    nats --> wf["Restate workflow"]
    wf --> rebuild["Rebuild affected pages"]
    wf --> purge["Purge CDN by tag"]
    wf --> idx["Reindex in Tantivy"]
    wf --> dfly["Invalidate Dragonfly keys"]
    purge --> cdn["CDN"]

    note["Ordering matters: purge only after the new<br/>page is retrievable, or a reader can cache a 404."]
```

Two rules carried over from a previous mistake: a cache entry must never store a null or a failed
lookup for the full TTL, and changing what a shared cache helper does requires listing the callers
whose behaviour changes first.

## Diagram 11: Media upload and processing

```mermaid
sequenceDiagram
    participant Pub as Publisher
    participant A as API
    participant T as TUS endpoint
    participant S as Private staging (R2)
    participant W as Restate workflow
    participant V as libvips / sharp
    participant Pu as Public CDN bucket
    participant P as PostgreSQL

    Pub->>A: request upload, declared type and size
    A->>A: authorize; enforce size and type limits
    A-->>Pub: TUS upload URL
    Pub->>T: resumable PUT, chunked
    T->>S: store in private staging
    T->>W: upload complete
    W->>V: sniff real content type from bytes
    W->>V: reject decompression bombs and oversized dimensions
    W->>V: strip metadata, generate AVIF and WebP variants
    W->>V: compute ThumbHash placeholder
    W->>Pu: write public variants
    W->>P: persist metadata in one transaction
    Note over W: Interrupted upload resumes.<br/>Orphans in staging are swept on a schedule.<br/>SVG is never served from the same origin.
```

The declared content type is treated as a hint. The bytes decide, because an attacker controls the
declaration and not the file contents.

## Diagram 12: Search indexing

```mermaid
flowchart LR
    tx["Article published / updated / unpublished"] --> ob["Outbox row, same transaction"]
    ob --> js["NATS JetStream"]
    js --> cons["Index consumer, idempotent by revision id"]
    cons --> tant["Tantivy index"]
    tant --> q["Query API: ranking, filters, highlights"]
    recon["Full rebuild from PostgreSQL"] --> tant

    note["Unpublishing must remove the document.<br/>A searchable draft is a data leak, so the<br/>delete path is tested, not assumed."]
```

The index is disposable by design: it is always rebuildable from PostgreSQL, so a corrupt index is an
operational inconvenience rather than data loss.
