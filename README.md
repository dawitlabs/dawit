# dawit.dev

A personal engineering publication. Articles are the product; everything else serves reading them.

A published article is a static file. It renders without JavaScript, without a database and without
any other service. Accounts, comments and reactions are a separate, server-rendered layer whose failure
cannot touch reading.

## Status

Live at https://dawit.dev since 2026-12-06 (Vercel, from `main`). The plan, with a status for every
item, is [`docs/ROADMAP.md`](docs/ROADMAP.md). Latest round: R01, production hardening
([`docs/engineering-journal/BLOG_APEX_R01.md`](docs/engineering-journal/BLOG_APEX_R01.md)).

| Measured                                | Value                                                                                                                    | Source                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| Article, Lighthouse mobile (production) | 100 / 100 / 100 / 100, LCP 1.1 s, TBT 0, CLS 0                                                                           | Dawit's PageSpeed Insights run, 2026-12-07 (before R01) |
| Article page JS, gzip                   | 24.97 kB eager, 20.23 kB deferred (islands)                                                                              | `pnpm check:routes`, 2026-12-08, R01                    |
| axe-core violations                     | 0: 6 routes x 2 themes at 1440 and 390, 7 routes x 2 themes at 768                                                       | `pnpm test:e2e`, 2026-12-08, R01                        |
| Unit and property tests                 | 187 (98 design tokens, 89 web)                                                                                           | `pnpm test`, 2026-12-08, R01                            |
| Database integration tests              | 20                                                                                                                       | `pnpm --filter @blog/web test:db`, 2026-12-08, R01      |
| Browser tests                           | 205 in the full suite (204 passed, 1 failed then fixed and re-run in a 127-test targeted run); 45 project-specific skips | `pnpm test:e2e`, 2026-12-08, R01                        |

## Running it

Requires Node 26, pnpm 10 and Bun 1.4 (pinned in `mise.toml`), and Docker for local Postgres.

```sh
pnpm install
pnpm db:up      # Postgres on 127.0.0.1:55433 (compose.yaml)
pnpm dev        # dev server on 4321; the design labs are routed here only
pnpm verify     # every gate, chained so the exit code is the verdict
```

Gates: `lint`, `fmt:check`, `typecheck`, `build`, `check:output`, `check:csp`, `check:routes`, `test`,
`size`, `deps:validate`, `knip`, `test:e2e`. Database suites:
`TEST_DATABASE_URL=… pnpm --filter @blog/web test:db` and
`MIGRATION_TEST_DATABASE_URL=… pnpm --filter @blog/web db:roundtrip`. Both refuse to run, with a
message, rather than skip when no database is given. CI runs all of it
(`.github/workflows/ci.yml`).

Copy `.env.example` to `apps/web/.env`, not the repository root.

## Layout

```
apps/web                  Astro 7 site: static pages, Svelte 5 islands, API routes
apps/web/src/lib/server   Auth, data, participation, observability, security
apps/web/src/labs         Rejected design prototypes and the motion lab (dev only)
apps/web/drizzle          Migrations, plus hand-written rollbacks in rollback/
packages/design-tokens    Tokens in TypeScript, contrast verified by tests
tests/e2e                 Playwright: accessibility, reading, participation, hardening
tooling/checks            Build-output gates: labs, CSP, route budgets
docs/                     Roadmap, ADRs, runbooks, specifications, journals
```

## Documentation

| Topic                      | Path                                                                               |
| -------------------------- | ---------------------------------------------------------------------------------- |
| Plan and statuses          | `docs/ROADMAP.md`                                                                  |
| Latest round               | `docs/engineering-journal/BLOG_APEX_R01.md`                                        |
| Audit that set R01's scope | `docs/audit/R00/R00_AUDIT.md`                                                      |
| Security                   | `docs/architecture/SECURITY_ARCHITECTURE.md`, `docs/security/THREAT_MODEL.md`      |
| Runbooks                   | `docs/runbooks/` (observability, data migrations, CI, mail, production activation) |
| Performance policy         | `docs/specifications/PERFORMANCE_BUDGETS.md`                                       |
| Product requirements       | `docs/specifications/PRODUCT_REQUIREMENTS.md`                                      |
| Decisions                  | `docs/decisions.md`, records in `docs/adr/`                                        |
| Traps worth knowing        | `docs/gotchas.md`                                                                  |

## Conventions

Documents distinguish what runs from what is designed, using the statuses defined in the roadmap. A
measurement without a command, a date and a commit behind it does not go in a document.
