# dawit.dev

A personal engineering publication. Articles are the product; everything else serves reading them.

A published article is a static file. It renders without JavaScript, without a database, and without
any of the services in `docs/architecture/`. That constraint is the architecture.

## Status

Round 01 of a long build. What works today: the publishing pipeline, three articles, the design token
system, and nine quality gates.

| Measured                      | Value                                  |
| ----------------------------- | -------------------------------------- |
| JavaScript on an article page | 15.46 kB gzip, against a 100 kB budget |
| CSS                           | 3.98 kB gzip                           |
| LCP / CLS (local lab)         | 244 ms / 0                             |
| Requests                      | 8                                      |
| axe-core violations           | 0 across 3 routes x 2 themes           |
| Tests                         | 44 unit and property, 34 browser       |

Full report: [`docs/engineering-journal/ROUND_01.md`](docs/engineering-journal/ROUND_01.md).

## Running it

Requires Node 26, pnpm 10 and Bun 1.4 (pinned in `mise.toml`).

```sh
pnpm install
pnpm dev        # dev server, port 4321
pnpm build      # static output to apps/web/dist
pnpm verify     # all nine gates, chained so the exit code is the gate
```

Individual gates: `lint`, `fmt:check`, `typecheck`, `build`, `test`, `size`, `deps:validate`, `knip`,
`test:e2e`.

Local infrastructure is in `infrastructure/docker/compose.yaml`, split into profiles because the full
set cannot run on two cores. Nothing starts by default and no image has been pulled yet.

## Layout

```
apps/web                  Astro 7 site: static output, Svelte islands
packages/design-tokens    Tokens in TypeScript, contrast verified by tests
infrastructure/docker     Compose profiles, pinned images
tests/e2e                 Playwright: accessibility, reading, visual, performance
tooling/benchmarks        hyperfine build and dev-server benchmarks
docs/                     Architecture, specifications, research, ADRs
```

## Documentation

| Topic                                            | Path                                        |
| ------------------------------------------------ | ------------------------------------------- |
| Round report                                     | `docs/engineering-journal/ROUND_01.md`      |
| Roadmap                                          | `docs/ROADMAP.md`                           |
| Decisions                                        | `docs/decisions.md`, records in `docs/adr/` |
| Traps worth knowing                              | `docs/gotchas.md`                           |
| Architecture, 21 diagrams                        | `docs/architecture/`                        |
| Specifications                                   | `docs/specifications/`                      |
| 241 technologies, versions and licences verified | `docs/research/TECHNOLOGY_MATRIX.md`        |
| Threat model                                     | `docs/security/THREAT_MODEL.md`             |

## Conventions

Documents distinguish what runs from what is designed. Dashed nodes in a diagram, and any status
below `INTEGRATED` in the technology matrix, mean it does not exist yet. A measurement without a
command behind it does not go in a document.
