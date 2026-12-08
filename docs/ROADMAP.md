# Roadmap

The one plan for `dawit.dev`. Rewritten 2026-12-08 in R01, replacing the 28-round programme, whose
numbering the work stopped following after Round 01 (R00 Phase A). Every old round is mapped below,
so nothing it promised is lost silently.

## Status vocabulary

| Status          | Meaning                                                                         |
| --------------- | ------------------------------------------------------------------------------- |
| **VERIFIED**    | Built, and proven by a check that is named and was run                          |
| **IMPLEMENTED** | Built, not yet proven by a dedicated check (or proven only in part)             |
| **PARTIAL**     | Some of the scope built; the rest is named                                      |
| **PLANNED**     | Scheduled in a numbered round below                                             |
| **DEFERRED**    | Deliberately not scheduled until a measured requirement justifies it            |
| **SUPERSEDED**  | Replaced by a different approach; the replacement is named                      |
| **BLOCKED**     | Cannot proceed without a decision or input from Dawit; the item needed is named |

## Principles that order the work

- Articles are the product. Reading survives the failure of every service.
- Nothing ships that a reader cannot use: no section without content, no control that cannot work.
- Infrastructure waits for a measured need. With three articles and no field data, no distributed
  system has one.
- A gate is not trusted until it has been made to fail. A measurement names its command, date and commit.

## The programme

| Round   | Purpose                                                                                                                                                                                                     | Status                                                                      |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| R00     | State reconciliation and audit                                                                                                                                                                              | Done 2026-12-08, CONDITIONAL PASS (`docs/audit/R00/R00_AUDIT.md`)           |
| **R01** | Production hardening: docs truth, CI, observability, security and data fixes, mail honesty, performance policy                                                                                              | This round; verdict in `docs/engineering-journal/BLOG_APEX_R01.md`          |
| R02     | The technical article engine: MDX, figures, sidenotes, diagrams, interactive figures, code annotations, reading-path fixes (phone fold, no-JS "Join in", callout anchors), a test-only long-article fixture | PLANNED. Needs the R01 CSP and CI; needs one article from Dawit to carry it |
| R03     | Discovery and subscription: `/tags/` index, series, full-text RSS, a no-JS search fallback, the `/p/` decision, newsletter                                                                                  | PLANNED. Newsletter needs mail (BLOCKED, see below)                         |
| Content | Long-form articles                                                                                                                                                                                          | Continuous, Dawit's. The main constraint on "world-class"                   |

R02 prerequisites are listed in the R01 journal.

## The 28-round programme, mapped

| Old round | Scope                                                       | Status        | Where it stands                                                                                                                                                      |
| --------- | ----------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01        | Foundation, tooling, tokens, reading experience             | VERIFIED      | `ROUND_01.md`                                                                                                                                                        |
| 02        | Design-system package, CSS interaction system, design lab   | PARTIAL       | Interaction system (02E) and tokens done; no `packages/design-system`, no design lab. The design-system package is DEFERRED until a second app needs it              |
| 03        | `apps/api` on Hono, Effect, oRPC; logging, health, Sentry   | SUPERSEDED    | The API is Astro endpoints. Logging, `/api/health` and a server-only Sentry boundary landed in R01                                                                   |
| 04        | Authoritative data: Postgres, Drizzle, invariants           | VERIFIED      | Neon + Drizzle, 4 migrations; R01 added the deletion invariants and a migration round-trip gate                                                                      |
| 05        | Identity and authorization                                  | PARTIAL       | Better Auth with GitHub and Google VERIFIED; email and password built, off; OpenFGA SUPERSEDED by server checks in each route (one owner, no relationships to model) |
| 06        | Authoring studio, notes, lab, research, series, bookmarks   | DEFERRED      | Series moves to R03. The rest waits for content that needs it                                                                                                        |
| 07        | Community and sync                                          | PARTIAL       | Comments, reactions, saved and read lists, moderation (R01) VERIFIED. Electric and TanStack DB DEFERRED                                                              |
| 08        | Events: NATS, outbox                                        | DEFERRED      | No consumer exists                                                                                                                                                   |
| 09        | Durable execution: Restate                                  | DEFERRED      | Nothing long-running to make durable                                                                                                                                 |
| 10        | Media pipeline                                              | DEFERRED      | No uploads. R02 figures are authored SVG in the repository                                                                                                           |
| 11        | Search service (Tantivy)                                    | DEFERRED      | Client-side index serves 3 articles in milliseconds; revisit past ~200 articles                                                                                      |
| 12        | Edge workers, Durable Objects                               | DEFERRED      | No measured need                                                                                                                                                     |
| 13        | Performance                                                 | PARTIAL       | Font subsetting, APEX JS halving, article Lighthouse mobile 100 (Dawit's PageSpeed run, 2026-12-07). Route budgets R01. Field vitals prepared, off                   |
| 14        | Analytics and data engineering                              | DEFERRED      | Field vitals (R01) are the only measurement planned                                                                                                                  |
| 15        | Caching and rate limiting with Dragonfly                    | SUPERSEDED    | Rate limits in Postgres (R01); CDN caching of static pages needs no cache service                                                                                    |
| 16        | Observability: OpenTelemetry, Sentry, web-vitals            | PARTIAL       | R01: structured logs, health, server-only Sentry prepared, web-vitals prepared. Activation BLOCKED on accounts and the privacy wording. OpenTelemetry DEFERRED       |
| 17        | Newsletter                                                  | PLANNED (R03) | Needs mail                                                                                                                                                           |
| 18        | Resilience and quality: failure domains, scanning, mutation | PARTIAL       | R01: CI with dependency audit, failure tests for the database. Mutation testing DEFERRED                                                                             |
| 19        | Deployment                                                  | VERIFIED      | Live on Vercel since 2026-12-06 via the git integration                                                                                                              |
| 20 to 22  | Telemetry SDK, integrations centre, intelligence studio     | DEFERRED      | No requirement                                                                                                                                                       |
| 23 to 28  | AI engineering and research                                 | DEFERRED      | No requirement. The Round 01 expectation stands: local inference is not viable on this machine                                                                       |

## Blocked on Dawit

| Item                                           | Needed                                                                                             |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Mail (reply emails, email sign-in, newsletter) | Verify a sending domain in Resend and set two env vars, or keep mail off (R01 hides every promise) |
| Error tracking                                 | Approve and create a Sentry Developer project; set `SENTRY_DSN`                                    |
| Field vitals                                   | Approve the privacy wording in `docs/runbooks/observability.md`; set `PUBLIC_WEB_VITALS=on`        |
| Production migration 0003 and the R01 deploy   | Explicit go-ahead; procedure in `docs/runbooks/data-migrations.md`                                 |
| Branch protection                              | Apply the settings in `docs/runbooks/ci-and-branch-protection.md` after CI runs green once         |
| Unused production secrets                      | Approve the removal list in the R01 journal                                                        |
| The R02 carrier article                        | Which article gets the first interactive figure                                                    |
| The motion lab choice                          | Pick from `/motion/` (dev only now); the losing libraries then get deleted                         |
| Old `/p/` posts                                | Port, redirect or retire                                                                           |
| The 58ch measure                               | Confirm it replaces the 60 to 75 character requirement                                             |
| Housekeeping                                   | Delete 4 merged branches, drop `stash@{0}`, fast-forward local `main`                              |

## Standing rules

- A measurement without a command behind it does not go in a document.
- No fabricated measurement, version, reference or integration.
- No empty section, placeholder card or form that posts nowhere.
- No paid resource, production migration, deploy or account activation without explicit authorization.
