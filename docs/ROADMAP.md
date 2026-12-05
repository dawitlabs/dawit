# Implementation roadmap

Five directives arrived in sequence, each adding scope: the master platform directive, the dawit.dev
product positioning, intelligence and integrations, AI engineering and research, and the advanced CSS
and design engineering system. They are integrated into one sequence here rather than kept as five
parallel plans.

**241 technologies are in scope. 21 are integrated or stronger. Round 01 is complete.**

## Ordering principle

Each round must leave the repository in a state where every gate passes and the public reading path
still works. The ordering follows dependencies, not interest:

- Authoritative data before anything derived from it.
- Events before anything that consumes them.
- The design system before the interfaces built from it.
- Authorization before any feature that needs a subject.
- Nothing that makes a reader wait for a service the article does not need.

## Completed

### Round 01: foundation, tooling, design tokens, reading experience

Workspace, toolchain pins, nine quality gates each proven to fail before being trusted, the design
token system with contrast as a build gate, the static publishing pipeline, three articles, the
reading experience verified at four viewport widths in both themes, and the architecture
documentation. Measured: 15.46 kB JS gzip against a 100 kB budget, CLS 0, 0 axe violations, 33
browser assertions, 44 unit and property tests.

Full report: `docs/engineering-journal/ROUND_01.md`.

## Next

### Round 02: design system package and the CSS interaction system

Absorbs Directive 5 in full. A dedicated `packages/design-system`; the complete button primitive
matrix (variants, sizes, icon handling, loading, disabled, destructive); complete component state
matrices; the formal motion system; `/studio/design-lab`; a browser-support assessment for each of the
~55 native CSS features named, each with a tested fallback; real rendering profiling rather than
claims; and `docs/design/` plus `docs/research/CSS_INTERACTION_RESEARCH.md` and
`docs/benchmarks/CSS_RENDERING_BENCHMARKS.md`.

Constraints that are not negotiable: focus indicators are never removed without an accessible
replacement, native zoom is never disabled, and critical content is never hidden behind hover.

### Round 03: application runtime

`apps/api` on Hono with Effect for typed errors and dependency injection, oRPC for end-to-end typed
procedures, structured logging with no PII, a health endpoint, and error tracking from the first
route.

### Round 04: authoritative data

PostgreSQL via the `database` profile, Drizzle schema and migrations, invariants as constraints rather
than application checks, and the first measured memory figures for a running service.

### Round 05: identity and authorization

Better Auth with email/password and OAuth, session rotation on login, provider-verified email required
for account linking. OpenFGA as the authorization service, with SpiceDB run in its comparison profile
and the result recorded. Negative tests for every rule. `/account`.

### Round 06: authoring studio and the remaining content types

`apps/studio`, revision history, scheduled publishing, `/notes`, `/lab`, `/research`, `/series`,
`/bookmarks`. The projects route is built and stays out of navigation until real projects exist.

### Round 07: community and sync

Comments with sanitization and moderation, reactions with a unique constraint, reading progress,
Electric shapes with server-minted scoped tokens, TanStack DB for optimistic mutations.

### Round 08: events

NATS JetStream, the transactional outbox, the relay, idempotent consumers, the event schema package,
and a test that delivers the same event twice and asserts one side effect.

### Round 09: durable execution

Restate for scheduled publishing, media processing and newsletter delivery. Verified by killing the
process mid-workflow and asserting it resumes without duplicating completed steps.

### Round 10: media

TUS resumable uploads, content-type sniffing from bytes, decompression-bomb limits, metadata
stripping, AVIF and WebP variants, ThumbHash placeholders, and a quota.

### Round 11: search

The Rust Tantivy service, incremental indexing from the event stream, and a test proving that
unpublishing removes the document from the index, because a searchable draft is a data leak.

### Round 12: edge

Workers for rate limiting and bot defence, Durable Objects for presence and live preview, and cache
keys that cannot mix an authenticated response into a shared cache.

### Round 13: performance

Driven by Round 01's measured finding that **fonts are 81% of an article page**. Subsetting first,
then everything else. Core Web Vitals field collection once deployed.

### Rounds 14 to 19: platform completion

Analytics and data engineering (14); caching and rate limiting with Dragonfly (15); observability with
OpenTelemetry, Sentry and web-vitals (16); the newsletter, which ships with its backend and not before
(17); resilience and quality, including the failure-domain tests named in
`docs/architecture/FAILURE_DOMAINS.md`, vulnerability scanning and mutation testing (18); and
deployment, which begins by establishing what currently serves `dawit.dev` and requires explicit
authorization for every paid resource (19).

### Rounds 20 to 22: intelligence and integrations

Directive 3. The consent-aware first-party telemetry SDK, which never captures credentials, tokens,
private content or unrestricted keystrokes and never gates reading on consent. The integrations centre
with encrypted credentials and signed webhooks. The intelligence studio over Parquet and DuckDB.

### Rounds 23 to 28: AI engineering and research

Directive 4. Computational publishing and browser-native AI with no automatic model download (23);
inference infrastructure, authorization required before any hosted or GPU spend (24); retrieval, where
the hard invariant is that drafts, private, administrative and reader data never enter a public index
(25); orchestration with agent tool execution disabled (26); training and MLOps (27); evaluation and
the knowledge graph, where an LLM score is never the sole proof of correctness (28).

Expect round 24 to conclude that local inference is not viable on an i5-6300U with no GPU. That is a
legitimate outcome to record rather than a problem to engineer around.

## Blocked on Dawit

| Item                                   | Needed                                                                                                                |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `/about` and the homepage introduction | His own words. Writing a biography for a real person is the one thing the positioning directive forbids most directly |
| Domain and deployment                  | Authorization, plus establishing what currently serves `dawit.dev`                                                    |
| Any paid resource                      | Authorization, with the price read from the provider first                                                            |
| Project showcase content               | Real projects. The route is built and hidden until then                                                               |

## Standing rules

- A technology's matrix status never advances without evidence naming the command or assertion.
- A gate is not trusted until it has been made to fail.
- No fabricated measurement, benchmark, version, document reference or integration.
- No empty section, placeholder card or form that posts nowhere.
- Reading survives the failure of every service.
