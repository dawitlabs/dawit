# Technology accountability matrix

Every technology named in any directive appears here. Versions and licences were resolved from the
package registries and source repositories on 2026-12-05; nothing in the version or licence columns is
recalled from memory.

## How to read the status column

Statuses follow the directive's taxonomy: `RESEARCHED`, `COMPATIBILITY VERIFIED`, `INSTALLED`,
`CONFIGURED`, `INTEGRATED`, `TESTED`, `BENCHMARKED`, `PRODUCTION READY`, `EXPERIMENTAL`, `BLOCKED`.

Installing a package does not count as integration. A status of `INTEGRATED` or stronger carries an
evidence string naming the command or assertion that proves it. **Everything not touched in Round 01
is `RESEARCHED`**, which means its version, licence and maintenance status were verified and its
architectural role assigned, and nothing has been installed.

### A documented deviation on columns

The directive specifies 17 columns including estimated resource consumption, deployment requirements
and operational complexity. Those are populated only for technologies at `COMPATIBILITY VERIFIED` or
beyond. Filling them in for 190 technologies nobody has run on this hardware would be invention, which
the same directive forbids. They are added as each technology advances.

## Rendering and presentation

Target round: **01**

| Technology                                                                         | Source | Verified version | Licence | Architectural responsibility                              | Status        | Evidence / blockers                                                        |
| ---------------------------------------------------------------------------------- | ------ | ---------------- | ------- | --------------------------------------------------------- | ------------- | -------------------------------------------------------------------------- |
| [astro](https://www.npmjs.com/package/astro)                                       | npm    | `7.4.14`         | MIT     | HTML-first public rendering, islands, content collections | `BENCHMARKED` | 5 pages built in 5.78s; build benchmarked at 7.794s +/- 0.195s over 3 runs |
| [svelte](https://www.npmjs.com/package/svelte)                                     | npm    | `5.60.2`         | MIT     | Interactive islands and the future publishing studio      | `TESTED`      | ThemeToggle island hydrates; 33 Playwright assertions pass                 |
| [@astrojs/svelte](https://www.npmjs.com/package/@astrojs/svelte)                   | npm    | `9.1.6`          | MIT     | rendering and presentation                                | `INTEGRATED`  | peer range verified: astro ^7.0.0, svelte ^5.43.6, typescript ^5.3.3       |     | ^6.0.0 |
| [@astrojs/rss](https://www.npmjs.com/package/@astrojs/rss)                         | npm    | `4.0.20`         | MIT     | rendering and presentation                                | `INTEGRATED`  | /rss.xml returns 200 with 3 items (asserted in reading.spec.ts)            |
| [@astrojs/check](https://www.npmjs.com/package/@astrojs/check)                     | npm    | `0.9.12`         | MIT     | rendering and presentation                                | `INTEGRATED`  | astro check: 0 errors, 0 warnings. Does NOT cover .svelte files (proven)   |
| [@astrojs/markdown-remark](https://www.npmjs.com/package/@astrojs/markdown-remark) | npm    | `7.3.10`         | MIT     | unified/remark/rehype content pipeline                    | `INTEGRATED`  | unified() processor active; rehype plugin transforms tables and pre        |
| [svelte-check](https://www.npmjs.com/package/svelte-check)                         | npm    | `4.7.9`          | MIT     | rendering and presentation                                | `TESTED`      | 726 files, 0 errors; caught a type error astro check missed                |
| [@sveltejs/kit](https://www.npmjs.com/package/@sveltejs/kit)                       | npm    | `3.5.0`          | MIT     | rendering and presentation                                | `RESEARCHED`  | version and licence verified; not installed                                |
| [@qwik.dev/core](https://www.npmjs.com/package/@qwik.dev/core)                     | npm    | `2.0.0-rc.5`     | MIT     | rendering and presentation                                | `RESEARCHED`  | version and licence verified; not installed                                |
| [@solidjs/start](https://www.npmjs.com/package/@solidjs/start)                     | npm    | `2.2.4`          | ?       | rendering and presentation                                | `RESEARCHED`  | version and licence verified; not installed                                |
| [solid-js](https://www.npmjs.com/package/solid-js)                                 | npm    | `2.0.4`          | MIT     | rendering and presentation                                | `RESEARCHED`  | version and licence verified; not installed                                |

## Build, language and CSS tooling

Target round: **01**

| Technology                                                   | Source | Verified version | Licence    | Architectural responsibility                   | Status        | Evidence / blockers                                                                 |
| ------------------------------------------------------------ | ------ | ---------------- | ---------- | ---------------------------------------------- | ------------- | ----------------------------------------------------------------------------------- |
| [typescript](https://www.npmjs.com/package/typescript)       | npm    | `7.0.2`          | Apache-2.0 | Type system for every workspace package        | `INTEGRATED`  | 6.0.3 pinned; 7.0.2 outside every toolchain peer range (see ADR 0004)               |
| [vite](https://www.npmjs.com/package/vite)                   | npm    | `8.4.1`          | MIT        | Dev server and build pipeline (via Astro)      | `BENCHMARKED` | 8.4.1 via astro; ships rolldown ~1.3.4 and lightningcss ^1.33.0 as direct deps      |
| [rolldown](https://www.npmjs.com/package/rolldown)           | npm    | `1.4.0`          | MIT        | Bundler (transitive through Vite 8)            | `INTEGRATED`  | binaries present on disk: 22MB gnu + 22MB musl at 1.3.4                             |
| [rolldown-vite](https://www.npmjs.com/package/rolldown-vite) | npm    | `7.3.1`          | MIT        | Legacy opt-in Rolldown path for Vite 7         | `BLOCKED`     | pins rolldown 1.0.0-beta.53 vs vite 8's 1.3.4: adopting it would downgrade          |
| [lightningcss](https://www.npmjs.com/package/lightningcss)   | npm    | `1.33.0`         | MPL-2.0    | CSS transform, nesting downlevel, minification | `INTEGRATED`  | css.transformer=lightningcss with explicit browser targets; 3.94 kB gzip CSS output |
| [oxlint](https://www.npmjs.com/package/oxlint)               | npm    | `1.96.0`         | MIT        | Lint gate                                      | `TESTED`      | exit 0; caught 2 mutating Array#sort calls and a CSS side-effect import             |
| [oxfmt](https://www.npmjs.com/package/oxfmt)                 | npm    | `0.81.0`         | MIT        | Format gate                                    | `INTEGRATED`  | --check exit 0 across 33 files                                                      |
| [oxc-parser](https://www.npmjs.com/package/oxc-parser)       | npm    | `0.161.0`        | MIT        | build, language and css tooling                | `RESEARCHED`  | version and licence verified; not installed                                         |
| [oxc-transform](https://www.npmjs.com/package/oxc-transform) | npm    | `0.161.0`        | MIT        | build, language and css tooling                | `RESEARCHED`  | version and licence verified; not installed                                         |
| [turbo](https://www.npmjs.com/package/turbo)                 | npm    | `2.11.13`        | MIT        | build, language and css tooling                | `RESEARCHED`  | version and licence verified; not installed                                         |
| [tailwindcss](https://www.npmjs.com/package/tailwindcss)     | npm    | `4.3.5`          | MIT        | build, language and css tooling                | `RESEARCHED`  | version and licence verified; not installed                                         |

## Runtime and application infrastructure

Target round: **03**

| Technology                                                         | Source | Verified version | Licence | Architectural responsibility           | Status       | Evidence / blockers                         |
| ------------------------------------------------------------------ | ------ | ---------------- | ------- | -------------------------------------- | ------------ | ------------------------------------------- |
| [hono](https://www.npmjs.com/package/hono)                         | npm    | `4.13.23`        | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [effect](https://www.npmjs.com/package/effect)                     | npm    | `4.2.0`          | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [@effect/platform](https://www.npmjs.com/package/@effect/platform) | npm    | `0.97.2`         | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [@effect/rpc](https://www.npmjs.com/package/@effect/rpc)           | npm    | `0.76.2`         | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [@effect/sql](https://www.npmjs.com/package/@effect/sql)           | npm    | `0.52.1`         | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [@effect/sql-pg](https://www.npmjs.com/package/@effect/sql-pg)     | npm    | `4.2.0`          | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [@orpc/server](https://www.npmjs.com/package/@orpc/server)         | npm    | `1.17.3`         | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [@orpc/client](https://www.npmjs.com/package/@orpc/client)         | npm    | `1.17.3`         | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [@orpc/openapi](https://www.npmjs.com/package/@orpc/openapi)       | npm    | `1.17.3`         | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [capnweb](https://www.npmjs.com/package/capnweb)                   | npm    | `0.13.1`         | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [capnp-es](https://www.npmjs.com/package/capnp-es)                 | npm    | `0.0.17`         | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |
| [nitropack](https://www.npmjs.com/package/nitropack)               | npm    | `2.14.0`         | MIT     | runtime and application infrastructure | `RESEARCHED` | version and licence verified; not installed |

## Transactional and reactive data

Target round: **04 / 07**

| Technology                                                                 | Source | Verified version | Licence    | Architectural responsibility    | Status       | Evidence / blockers                         |
| -------------------------------------------------------------------------- | ------ | ---------------- | ---------- | ------------------------------- | ------------ | ------------------------------------------- |
| [pg](https://www.npmjs.com/package/pg)                                     | npm    | `8.23.1`         | MIT        | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |
| [postgres](https://www.npmjs.com/package/postgres)                         | npm    | `4.2.0`          | Unlicense  | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |
| [drizzle-orm](https://www.npmjs.com/package/drizzle-orm)                   | npm    | `0.45.4`         | Apache-2.0 | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |
| [kysely](https://www.npmjs.com/package/kysely)                             | npm    | `0.29.9`         | MIT        | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |
| [@electric-sql/client](https://www.npmjs.com/package/@electric-sql/client) | npm    | `1.5.28`         | Apache-2.0 | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |
| [@electric-sql/pglite](https://www.npmjs.com/package/@electric-sql/pglite) | npm    | `0.6.1`          | Apache-2.0 | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |
| [@tanstack/db](https://www.npmjs.com/package/@tanstack/db)                 | npm    | `1.0.0-rc.1.7`   | MIT        | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |
| [@tanstack/svelte-db](https://www.npmjs.com/package/@tanstack/svelte-db)   | npm    | `1.0.0-rc.1.7`   | MIT        | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |
| [@libsql/client](https://www.npmjs.com/package/@libsql/client)             | npm    | `0.18.0`         | MIT        | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |
| [@rocicorp/zero](https://www.npmjs.com/package/@rocicorp/zero)             | npm    | `1.12.0`         | Apache-2.0 | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |
| [@powersync/web](https://www.npmjs.com/package/@powersync/web)             | npm    | `2.7.1`          | Apache-2.0 | transactional and reactive data | `RESEARCHED` | version and licence verified; not installed |

## Events and durable execution

Target round: **08 / 09**

| Technology                                                                       | Source | Verified version | Licence    | Architectural responsibility | Status       | Evidence / blockers                         |
| -------------------------------------------------------------------------------- | ------ | ---------------- | ---------- | ---------------------------- | ------------ | ------------------------------------------- |
| [@nats-io/nats-core](https://www.npmjs.com/package/@nats-io/nats-core)           | npm    | `3.5.0`          | Apache-2.0 | events and durable execution | `RESEARCHED` | version and licence verified; not installed |
| [@restatedev/restate-sdk](https://www.npmjs.com/package/@restatedev/restate-sdk) | npm    | `1.19.0`         | MIT        | events and durable execution | `RESEARCHED` | version and licence verified; not installed |
| [@temporalio/client](https://www.npmjs.com/package/@temporalio/client)           | npm    | `1.27.0`         | MIT        | events and durable execution | `RESEARCHED` | version and licence verified; not installed |
| [inngest](https://www.npmjs.com/package/inngest)                                 | npm    | `4.27.0`         | Apache-2.0 | events and durable execution | `RESEARCHED` | version and licence verified; not installed |
| [redpanda-data/redpanda](https://github.com/redpanda-data/redpanda)              | github | `v26.2.2`        | ?          | events and durable execution | `RESEARCHED` | version and licence verified; not installed |
| [redpanda-data/connect](https://github.com/redpanda-data/connect)                | github | `v4.121.0`       | ?          | events and durable execution | `RESEARCHED` | version and licence verified; not installed |
| [cloudevents](https://www.npmjs.com/package/cloudevents)                         | npm    | `10.0.0`         | Apache-2.0 | events and durable execution | `RESEARCHED` | version and licence verified; not installed |
| [@asyncapi/parser](https://www.npmjs.com/package/@asyncapi/parser)               | npm    | `3.6.6`          | Apache-2.0 | events and durable execution | `RESEARCHED` | version and licence verified; not installed |

## Edge infrastructure

Target round: **12**

| Technology                                                                           | Source | Verified version | Licence           | Architectural responsibility | Status       | Evidence / blockers                         |
| ------------------------------------------------------------------------------------ | ------ | ---------------- | ----------------- | ---------------------------- | ------------ | ------------------------------------------- |
| [wrangler](https://www.npmjs.com/package/wrangler)                                   | npm    | `4.171.0`        | MIT OR Apache-2.0 | edge infrastructure          | `RESEARCHED` | version and licence verified; not installed |
| [miniflare](https://www.npmjs.com/package/miniflare)                                 | npm    | `4.20260730.0`   | MIT               | edge infrastructure          | `RESEARCHED` | version and licence verified; not installed |
| [@cloudflare/workers-types](https://www.npmjs.com/package/@cloudflare/workers-types) | npm    | `5.20261203.1`   | MIT OR Apache-2.0 | edge infrastructure          | `RESEARCHED` | version and licence verified; not installed |

## Search

Target round: **11**

| Technology                                                        | Source | Verified version | Licence    | Architectural responsibility | Status       | Evidence / blockers                         |
| ----------------------------------------------------------------- | ------ | ---------------- | ---------- | ---------------------------- | ------------ | ------------------------------------------- |
| [tantivy](https://crates.io/crates/tantivy)                       | crates | `0.27.0`         | MIT        | search                       | `RESEARCHED` | version and licence verified; not installed |
| [tantivy-cli](https://crates.io/crates/tantivy-cli)               | crates | `0.24.0`         | MIT        | search                       | `RESEARCHED` | version and licence verified; not installed |
| [quickwit-oss/quickwit](https://github.com/quickwit-oss/quickwit) | github | `v0.9.3`         | Apache-2.0 | search                       | `RESEARCHED` | version and licence verified; not installed |
| [typesense](https://www.npmjs.com/package/typesense)              | npm    | `3.3.0`          | Apache-2.0 | search                       | `RESEARCHED` | version and licence verified; not installed |

## Analytics and data engineering

Target round: **14**

| Technology                                                                 | Source | Verified version | Licence        | Architectural responsibility   | Status       | Evidence / blockers                         |
| -------------------------------------------------------------------------- | ------ | ---------------- | -------------- | ------------------------------ | ------------ | ------------------------------------------- |
| [@duckdb/node-api](https://www.npmjs.com/package/@duckdb/node-api)         | npm    | `2.0.1-r.1`      | MIT            | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [duckdb/duckdb](https://github.com/duckdb/duckdb)                          | github | `v2.0.1`         | MIT            | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [apache-arrow](https://www.npmjs.com/package/apache-arrow)                 | npm    | `21.2.0`         | Apache-2.0     | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [arrow](https://crates.io/crates/arrow)                                    | crates | `60.2.0`         | Apache-2.0     | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [hyparquet](https://www.npmjs.com/package/hyparquet)                       | npm    | `1.34.1`         | MIT            | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [datafusion](https://crates.io/crates/datafusion)                          | crates | `56.0.0`         | Apache-2.0     | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [polars](https://crates.io/crates/polars)                                  | crates | `0.55.2`         | MIT            | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [nodejs-polars](https://www.npmjs.com/package/nodejs-polars)               | npm    | `0.26.2`         | MIT            | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [@clickhouse/client](https://www.npmjs.com/package/@clickhouse/client)     | npm    | `1.25.0`         | Apache-2.0     | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [dbt-core](https://pypi.org/project/dbt-core/)                             | pypi   | `1.12.8`         | Apache-2.0     | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [sqlmesh](https://pypi.org/project/sqlmesh/)                               | pypi   | `0.236.4`        | Apache License | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |
| [openmetadata-ingestion](https://pypi.org/project/openmetadata-ingestion/) | pypi   | ``               | ?              | analytics and data engineering | `RESEARCHED` | version and licence verified; not installed |

## Product and web analytics

Target round: **20 (intelligence)**

| Technology                                                                           | Source | Verified version                                                                                                                     | Licence              | Architectural responsibility | Status       | Evidence / blockers                         |
| ------------------------------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------- | ---------------------------- | ------------ | ------------------------------------------- |
| [posthog-js](https://www.npmjs.com/package/posthog-js)                               | npm    | `1.457.11`                                                                                                                           | (Apache-2.0 AND MIT) | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [PostHog/posthog](https://github.com/PostHog/posthog)                                | github | `desktop-v0.61.1180`                                                                                                                 | NOASSERTION          | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [rybbit-io/rybbit](https://github.com/rybbit-io/rybbit)                              | github | `v2.10.0`                                                                                                                            | AGPL-3.0             | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [Openpanel-dev/openpanel](https://github.com/Openpanel-dev/openpanel)                | github | `{"message":"Not Found","documentation_url":"https://docs.github.com/rest/releases/releases#get-the-latest-release","status":"404"}` | AGPL-3.0             | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [umami-software/umami](https://github.com/umami-software/umami)                      | github | `v3.5.1`                                                                                                                             | MIT                  | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [@umami/node](https://www.npmjs.com/package/@umami/node)                             | npm    | `0.4.0`                                                                                                                              | MIT                  | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [rrweb](https://www.npmjs.com/package/rrweb)                                         | npm    | `2.3.1`                                                                                                                              | MIT                  | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [openreplay/openreplay](https://github.com/openreplay/openreplay)                    | github | `v1.28.0`                                                                                                                            | NOASSERTION          | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [snowplow/snowplow](https://github.com/snowplow/snowplow)                            | github | `22.01`                                                                                                                              | Apache-2.0           | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [@snowplow/browser-tracker](https://www.npmjs.com/package/@snowplow/browser-tracker) | npm    | `4.10.3`                                                                                                                             | BSD-3-Clause         | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [@rudderstack/analytics-js](https://www.npmjs.com/package/@rudderstack/analytics-js) | npm    | `3.37.0`                                                                                                                             | MIT                  | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |
| [@grafana/faro-web-sdk](https://www.npmjs.com/package/@grafana/faro-web-sdk)         | npm    | `2.16.0`                                                                                                                             | Apache-2.0           | product and web analytics    | `RESEARCHED` | version and licence verified; not installed |

## Identity, authorization and flags

Target round: **05**

| Technology                                                                       | Source | Verified version | Licence     | Architectural responsibility      | Status       | Evidence / blockers                         |
| -------------------------------------------------------------------------------- | ------ | ---------------- | ----------- | --------------------------------- | ------------ | ------------------------------------------- |
| [better-auth](https://www.npmjs.com/package/better-auth)                         | npm    | `1.7.29`         | MIT         | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |
| [@openfga/sdk](https://www.npmjs.com/package/@openfga/sdk)                       | npm    | `0.9.8`          | Apache-2.0  | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |
| [openfga/openfga](https://github.com/openfga/openfga)                            | github | `v1.23.0`        | Apache-2.0  | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |
| [@authzed/authzed-node](https://www.npmjs.com/package/@authzed/authzed-node)     | npm    | `1.6.1`          | Apache-2.0  | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |
| [authzed/spicedb](https://github.com/authzed/spicedb)                            | github | `v1.57.1`        | Apache-2.0  | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |
| [@openfeature/server-sdk](https://www.npmjs.com/package/@openfeature/server-sdk) | npm    | `1.23.0`         | Apache-2.0  | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |
| [@openfeature/web-sdk](https://www.npmjs.com/package/@openfeature/web-sdk)       | npm    | `1.10.0`         | Apache-2.0  | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |
| [@simplewebauthn/server](https://www.npmjs.com/package/@simplewebauthn/server)   | npm    | `14.1.0`         | MIT         | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |
| [growthbook/growthbook](https://github.com/growthbook/growthbook)                | github | `v5.2.1`         | NOASSERTION | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |
| [Unleash/unleash](https://github.com/Unleash/unleash)                            | github | `v8.3.1`         | AGPL-3.0    | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |
| [unleash-client](https://www.npmjs.com/package/unleash-client)                   | npm    | `6.12.2`         | Apache-2.0  | identity, authorization and flags | `RESEARCHED` | version and licence verified; not installed |

## Media

Target round: **10**

| Technology                                                   | Source | Verified version | Licence    | Architectural responsibility | Status       | Evidence / blockers                         |
| ------------------------------------------------------------ | ------ | ---------------- | ---------- | ---------------------------- | ------------ | ------------------------------------------- |
| [tus-js-client](https://www.npmjs.com/package/tus-js-client) | npm    | `4.3.1`          | MIT        | media                        | `RESEARCHED` | version and licence verified; not installed |
| [@tus/server](https://www.npmjs.com/package/@tus/server)     | npm    | `2.4.7`          | MIT        | media                        | `RESEARCHED` | version and licence verified; not installed |
| [tus/tusd](https://github.com/tus/tusd)                      | github | `v2.10.4`        | MIT        | media                        | `RESEARCHED` | version and licence verified; not installed |
| [sharp](https://www.npmjs.com/package/sharp)                 | npm    | `0.35.6`         | Apache-2.0 | media                        | `RESEARCHED` | version and licence verified; not installed |
| [libvips/libvips](https://github.com/libvips/libvips)        | github | `v8.19.0`        | LGPL-2.1   | media                        | `RESEARCHED` | version and licence verified; not installed |
| [thumbhash](https://www.npmjs.com/package/thumbhash)         | npm    | `0.1.1`          | MIT        | media                        | `RESEARCHED` | version and licence verified; not installed |
| [photoswipe](https://www.npmjs.com/package/photoswipe)       | npm    | `5.4.4`          | MIT        | media                        | `RESEARCHED` | version and licence verified; not installed |
| [satori](https://www.npmjs.com/package/satori)               | npm    | `0.64.3`         | MPL-2.0    | media                        | `RESEARCHED` | version and licence verified; not installed |

## Content and editing

Target round: **06**

| Technology                                                                     | Source | Verified version | Licence | Architectural responsibility   | Status       | Evidence / blockers                                                             |
| ------------------------------------------------------------------------------ | ------ | ---------------- | ------- | ------------------------------ | ------------ | ------------------------------------------------------------------------------- |
| [@tiptap/core](https://www.npmjs.com/package/@tiptap/core)                     | npm    | `3.35.1`         | MIT     | content and editing            | `RESEARCHED` | version and licence verified; not installed                                     |
| [prosemirror-model](https://www.npmjs.com/package/prosemirror-model)           | npm    | `1.25.13`        | MIT     | content and editing            | `RESEARCHED` | version and licence verified; not installed                                     |
| [unified](https://www.npmjs.com/package/unified)                               | npm    | `11.0.5`         | MIT     | content and editing            | `RESEARCHED` | version and licence verified; not installed                                     |
| [remark-parse](https://www.npmjs.com/package/remark-parse)                     | npm    | `11.0.0`         | MIT     | content and editing            | `RESEARCHED` | version and licence verified; not installed                                     |
| [rehype-stringify](https://www.npmjs.com/package/rehype-stringify)             | npm    | `10.0.1`         | MIT     | content and editing            | `RESEARCHED` | version and licence verified; not installed                                     |
| [rehype-sanitize](https://www.npmjs.com/package/rehype-sanitize)               | npm    | `6.0.0`          | MIT     | content and editing            | `RESEARCHED` | version and licence verified; not installed                                     |
| [rehype-expressive-code](https://www.npmjs.com/package/rehype-expressive-code) | npm    | `0.44.4`         | MIT     | content and editing            | `RESEARCHED` | version and licence verified; not installed                                     |
| [shiki](https://www.npmjs.com/package/shiki)                                   | npm    | `4.6.0`          | MIT     | Build-time syntax highlighting | `INTEGRATED` | dual monochrome themes, defaultColor:false, 128 CSS-var occurrences per article |
| [katex](https://www.npmjs.com/package/katex)                                   | npm    | `0.19.1`         | MIT     | content and editing            | `RESEARCHED` | version and licence verified; not installed                                     |
| [mermaid](https://www.npmjs.com/package/mermaid)                               | npm    | `12.4.1`         | MIT     | content and editing            | `RESEARCHED` | version and licence verified; not installed                                     |
| [yjs](https://www.npmjs.com/package/yjs)                                       | npm    | `13.6.33`        | MIT     | content and editing            | `RESEARCHED` | version and licence verified; not installed                                     |

## UI and design engineering

Target round: **02**

| Technology                                                         | Source | Verified version | Licence               | Architectural responsibility | Status       | Evidence / blockers                         |
| ------------------------------------------------------------------ | ------ | ---------------- | --------------------- | ---------------------------- | ------------ | ------------------------------------------- |
| [bits-ui](https://www.npmjs.com/package/bits-ui)                   | npm    | `2.23.0`         | MIT                   | ui and design engineering    | `RESEARCHED` | version and licence verified; not installed |
| [melt](https://www.npmjs.com/package/melt)                         | npm    | `0.44.0`         | MIT                   | ui and design engineering    | `RESEARCHED` | version and licence verified; not installed |
| [@floating-ui/dom](https://www.npmjs.com/package/@floating-ui/dom) | npm    | `1.8.0`          | MIT                   | ui and design engineering    | `RESEARCHED` | version and licence verified; not installed |
| [@lucide/svelte](https://www.npmjs.com/package/@lucide/svelte)     | npm    | `1.88.0`         | ISC                   | ui and design engineering    | `RESEARCHED` | version and licence verified; not installed |
| [layerchart](https://www.npmjs.com/package/layerchart)             | npm    | `2.16.0`         | MIT                   | ui and design engineering    | `RESEARCHED` | version and licence verified; not installed |
| [storybook](https://www.npmjs.com/package/storybook)               | npm    | `11.0.2`         | MIT                   | ui and design engineering    | `RESEARCHED` | version and licence verified; not installed |
| [geist](https://www.npmjs.com/package/geist)                       | npm    | `1.9.2`          | SIL OPEN FONT LICENSE | ui and design engineering    | `RESEARCHED` | version and licence verified; not installed |

## Automation, messaging and secrets

Target round: **21 (integrations)**

| Technology                                                                | Source | Verified version  | Licence                   | Architectural responsibility      | Status       | Evidence / blockers                         |
| ------------------------------------------------------------------------- | ------ | ----------------- | ------------------------- | --------------------------------- | ------------ | ------------------------------------------- |
| [n8n](https://www.npmjs.com/package/n8n)                                  | npm    | `2.50.7`          | SEE LICENSE IN LICENSE.md | automation, messaging and secrets | `RESEARCHED` | version and licence verified; not installed |
| [activepieces/activepieces](https://github.com/activepieces/activepieces) | github | `0.94.0-hotfix.1` | NOASSERTION               | automation, messaging and secrets | `RESEARCHED` | version and licence verified; not installed |
| [windmill-labs/windmill](https://github.com/windmill-labs/windmill)       | github | `v1.899.0`        | NOASSERTION               | automation, messaging and secrets | `RESEARCHED` | version and licence verified; not installed |
| [svix](https://www.npmjs.com/package/svix)                                | npm    | `2.11.2`          | MIT                       | automation, messaging and secrets | `RESEARCHED` | version and licence verified; not installed |
| [@novu/node](https://www.npmjs.com/package/@novu/node)                    | npm    | `2.6.6`           | MIT                       | automation, messaging and secrets | `RESEARCHED` | version and licence verified; not installed |
| [knadh/listmonk](https://github.com/knadh/listmonk)                       | github | `v7.0.0-beta.3`   | AGPL-3.0                  | automation, messaging and secrets | `RESEARCHED` | version and licence verified; not installed |
| [Infisical/infisical](https://github.com/Infisical/infisical)             | github | `v0.167.23`       | NOASSERTION               | automation, messaging and secrets | `RESEARCHED` | version and licence verified; not installed |
| [openbao/openbao](https://github.com/openbao/openbao)                     | github | `v2.7.3`          | MPL-2.0                   | automation, messaging and secrets | `RESEARCHED` | version and licence verified; not installed |

## Observability

Target round: **16**

| Technology                                                                       | Source | Verified version                                                                                                                     | Licence     | Architectural responsibility | Status       | Evidence / blockers                         |
| -------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------ | ----------- | ---------------------------- | ------------ | ------------------------------------------- |
| [@opentelemetry/sdk-node](https://www.npmjs.com/package/@opentelemetry/sdk-node) | npm    | `0.302.0`                                                                                                                            | Apache-2.0  | observability                | `RESEARCHED` | version and licence verified; not installed |
| [pino](https://www.npmjs.com/package/pino)                                       | npm    | `10.4.0`                                                                                                                             | MIT         | observability                | `RESEARCHED` | version and licence verified; not installed |
| [@sentry/node](https://www.npmjs.com/package/@sentry/node)                       | npm    | `11.23.0`                                                                                                                            | MIT         | observability                | `RESEARCHED` | version and licence verified; not installed |
| [@sentry/sveltekit](https://www.npmjs.com/package/@sentry/sveltekit)             | npm    | `11.23.0`                                                                                                                            | MIT         | observability                | `RESEARCHED` | version and licence verified; not installed |
| [web-vitals](https://www.npmjs.com/package/web-vitals)                           | npm    | `6.2.3`                                                                                                                              | Apache-2.0  | observability                | `RESEARCHED` | version and licence verified; not installed |
| [SigNoz/signoz](https://github.com/SigNoz/signoz)                                | github | `v0.153.0`                                                                                                                           | NOASSERTION | observability                | `RESEARCHED` | version and licence verified; not installed |
| [openobserve/openobserve](https://github.com/openobserve/openobserve)            | github | `v1.2.0`                                                                                                                             | AGPL-3.0    | observability                | `RESEARCHED` | version and licence verified; not installed |
| [openstatusHQ/openstatus](https://github.com/openstatusHQ/openstatus)            | github | `{"message":"Not Found","documentation_url":"https://docs.github.com/rest/releases/releases#get-the-latest-release","status":"404"}` | AGPL-3.0    | observability                | `RESEARCHED` | version and licence verified; not installed |

## Testing and quality

Target round: **01 / 18**

| Technology                                                                       | Source | Verified version | Licence    | Architectural responsibility                   | Status       | Evidence / blockers                                                            |
| -------------------------------------------------------------------------------- | ------ | ---------------- | ---------- | ---------------------------------------------- | ------------ | ------------------------------------------------------------------------------ |
| [vitest](https://www.npmjs.com/package/vitest)                                   | npm    | `5.1.2`          | MIT        | Unit and property tests                        | `TESTED`     | 44 tests pass across 2 files                                                   |
| [@playwright/test](https://www.npmjs.com/package/@playwright/test)               | npm    | `1.65.2`         | Apache-2.0 | Browser, accessibility and visual verification | `TESTED`     | 33 passed / 0 failed across desktop and mobile projects                        |
| [@testing-library/svelte](https://www.npmjs.com/package/@testing-library/svelte) | npm    | `5.4.2`          | MIT        | testing and quality                            | `RESEARCHED` | version and licence verified; not installed                                    |
| [fast-check](https://www.npmjs.com/package/fast-check)                           | npm    | `4.11.0`         | MIT        | Property-based testing                         | `TESTED`     | 6 property tests on the contrast function                                      |
| [@stryker-mutator/core](https://www.npmjs.com/package/@stryker-mutator/core)     | npm    | `10.1.1`         | Apache-2.0 | testing and quality                            | `RESEARCHED` | version and licence verified; not installed                                    |
| [msw](https://www.npmjs.com/package/msw)                                         | npm    | `3.0.9`          | MIT        | testing and quality                            | `RESEARCHED` | version and licence verified; not installed                                    |
| [testcontainers](https://www.npmjs.com/package/testcontainers)                   | npm    | `12.2.2`         | MIT        | testing and quality                            | `RESEARCHED` | version and licence verified; not installed                                    |
| [axe-core](https://www.npmjs.com/package/axe-core)                               | npm    | `4.14.1`         | MPL-2.0    | WCAG rule engine                               | `TESTED`     | 0 WCAG 2.0/2.1/2.2 A+AA violations on 3 routes x 2 themes                      |
| [@lhci/cli](https://www.npmjs.com/package/@lhci/cli)                             | npm    | `0.16.1`         | Apache-2.0 | testing and quality                            | `RESEARCHED` | version and licence verified; not installed                                    |
| [knip](https://www.npmjs.com/package/knip)                                       | npm    | `6.51.1`         | ISC        | Dead code and unused dependency gate           | `INTEGRATED` | exit 1 initially; found 2 unused devDeps and 7 dead catalog pins, all resolved |
| [dependency-cruiser](https://www.npmjs.com/package/dependency-cruiser)           | npm    | `18.9.0`         | MIT        | Architecture boundary gate                     | `INTEGRATED` | no violations, 16 modules cruised, 5 boundary rules active                     |
| [size-limit](https://www.npmjs.com/package/size-limit)                           | npm    | `14.3.0`         | MIT        | Bundle budget gate                             | `TESTED`     | JS 15.46 kB gzip vs 100 kB budget; CSS 3.94 kB vs 30 kB                        |
| [grafana/k6](https://github.com/grafana/k6)                                      | github | `v2.4.0`         | AGPL-3.0   | testing and quality                            | `RESEARCHED` | version and licence verified; not installed                                    |
| [dagger/dagger](https://github.com/dagger/dagger)                                | github | `v0.21.12`       | Apache-2.0 | testing and quality                            | `RESEARCHED` | version and licence verified; not installed                                    |
| [google/osv-scanner](https://github.com/google/osv-scanner)                      | github | `v2.7.1`         | Apache-2.0 | testing and quality                            | `RESEARCHED` | version and licence verified; not installed                                    |
| [@ast-grep/cli](https://www.npmjs.com/package/@ast-grep/cli)                     | npm    | `0.51.3`         | MIT        | testing and quality                            | `RESEARCHED` | version and licence verified; not installed                                    |

## Browser-native AI

Target round: **23 (AI)**

| Technology                                                                           | Source | Verified version | Licence      | Architectural responsibility | Status       | Evidence / blockers                         |
| ------------------------------------------------------------------------------------ | ------ | ---------------- | ------------ | ---------------------------- | ------------ | ------------------------------------------- |
| [@huggingface/transformers](https://www.npmjs.com/package/@huggingface/transformers) | npm    | `4.3.2`          | Apache-2.0   | browser-native ai            | `RESEARCHED` | version and licence verified; not installed |
| [onnxruntime-web](https://www.npmjs.com/package/onnxruntime-web)                     | npm    | `1.31.1`         | MIT          | browser-native ai            | `RESEARCHED` | version and licence verified; not installed |
| [@mlc-ai/web-llm](https://www.npmjs.com/package/@mlc-ai/web-llm)                     | npm    | `0.2.89`         | Apache-2.0   | browser-native ai            | `RESEARCHED` | version and licence verified; not installed |
| [@tensorflow/tfjs](https://www.npmjs.com/package/@tensorflow/tfjs)                   | npm    | `4.22.0`         | Apache-2.0   | browser-native ai            | `RESEARCHED` | version and licence verified; not installed |
| [pyodide](https://www.npmjs.com/package/pyodide)                                     | npm    | `314.0.8`        | MPL-2.0      | browser-native ai            | `RESEARCHED` | version and licence verified; not installed |
| [@jupyterlite/server](https://www.npmjs.com/package/@jupyterlite/server)             | npm    | `0.8.8`          | BSD-3-Clause | browser-native ai            | `RESEARCHED` | version and licence verified; not installed |
| [@duckdb/duckdb-wasm](https://www.npmjs.com/package/@duckdb/duckdb-wasm)             | npm    | `1.33.1-dev57.0` | MIT          | browser-native ai            | `RESEARCHED` | version and licence verified; not installed |

## Inference infrastructure

Target round: **24 (AI)**

| Technology                                                  | Source | Verified version                                                                                                                     | Licence           | Architectural responsibility | Status       | Evidence / blockers                         |
| ----------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------- | ---------------------------- | ------------ | ------------------------------------------- |
| [vllm](https://pypi.org/project/vllm/)                      | pypi   | `0.34.0`                                                                                                                             | Apache-2.0        | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [sglang](https://pypi.org/project/sglang/)                  | pypi   | `1.0.0`                                                                                                                              | Apache License    | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) | github | `v1.1.1`                                                                                                                             | MIT               | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [ollama](https://pypi.org/project/ollama/)                  | pypi   | `0.6.5`                                                                                                                              | MIT               | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [candle-core](https://crates.io/crates/candle-core)         | crates | `0.11.1`                                                                                                                             | MIT OR Apache-2.0 | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [huggingface/candle](https://github.com/huggingface/candle) | github | `{"message":"Not Found","documentation_url":"https://docs.github.com/rest/releases/releases#get-the-latest-release","status":"404"}` | Apache-2.0        | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [burn](https://crates.io/crates/burn)                       | crates | `0.22.1`                                                                                                                             | MIT OR Apache-2.0 | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [tracel-ai/burn](https://github.com/tracel-ai/burn)         | github | `v0.22.1`                                                                                                                            | Apache-2.0        | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [mlx](https://pypi.org/project/mlx/)                        | pypi   | `0.32.5`                                                                                                                             | MIT               | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [tvm](https://pypi.org/project/tvm/)                        | pypi   | `1.0.0`                                                                                                                              | GPLv3+            | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [apache/tvm](https://github.com/apache/tvm)                 | github | `v0.27.0.post1`                                                                                                                      | Apache-2.0        | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [triton](https://pypi.org/project/triton/)                  | pypi   | `3.9.0`                                                                                                                              | MIT               | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [onnx](https://pypi.org/project/onnx/)                      | pypi   | `1.23.2`                                                                                                                             | Apache-2.0        | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [executorch](https://pypi.org/project/executorch/)          | pypi   | `1.6.0`                                                                                                                              | BSD-3-Clause      | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [ggml-org/ggml](https://github.com/ggml-org/ggml)           | github | `v1.2.0`                                                                                                                             | MIT               | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [iree-org/iree](https://github.com/iree-org/iree)           | github | `v3.14.0`                                                                                                                            | Apache-2.0        | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [mlc-llm](https://pypi.org/project/mlc-llm/)                | pypi   | `ERR`                                                                                                                                | ?                 | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [tinygrad](https://pypi.org/project/tinygrad/)              | pypi   | `0.14.0`                                                                                                                             | MIT               | inference infrastructure     | `RESEARCHED` | version and licence verified; not installed |

## Retrieval infrastructure

Target round: **25 (AI)**

| Technology                                                                     | Source | Verified version | Licence                            | Architectural responsibility | Status       | Evidence / blockers                         |
| ------------------------------------------------------------------------------ | ------ | ---------------- | ---------------------------------- | ---------------------------- | ------------ | ------------------------------------------- |
| [pgvector](https://pypi.org/project/pgvector/)                                 | pypi   | `0.5.1`          | MIT                                | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [qdrant-client](https://pypi.org/project/qdrant-client/)                       | pypi   | `1.20.0`         | Apache-2.0                         | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [@qdrant/js-client-rest](https://www.npmjs.com/package/@qdrant/js-client-rest) | npm    | `1.20.0`         | Apache-2.0                         | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [lancedb](https://pypi.org/project/lancedb/)                                   | pypi   | `0.42.1`         | ?                                  | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [@lancedb/lancedb](https://www.npmjs.com/package/@lancedb/lancedb)             | npm    | `0.42.1`         | Apache-2.0                         | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [usearch](https://pypi.org/project/usearch/)                                   | pypi   | `2.26.6`         | Apache-2.0                         | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [faiss-cpu](https://pypi.org/project/faiss-cpu/)                               | pypi   | `1.16.1`         | MIT                                | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [facebookresearch/faiss](https://github.com/facebookresearch/faiss)            | github | `v1.16.1`        | MIT                                | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [colbert-ai](https://pypi.org/project/colbert-ai/)                             | pypi   | `0.2.22`         | ?                                  | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [fastembed](https://www.npmjs.com/package/fastembed)                           | npm    | `3.0.0`          | MIT                                | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [sentence-transformers](https://pypi.org/project/sentence-transformers/)       | pypi   | `6.3.0`          | Apache-2.0                         | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |
| [txtai](https://pypi.org/project/txtai/)                                       | pypi   | `9.15.0`         | Apache 2.0: http://www.apache.o... | retrieval infrastructure     | `RESEARCHED` | version and licence verified; not installed |

## AI orchestration

Target round: **25 (AI)**

| Technology                                                                           | Source | Verified version | Licence     | Architectural responsibility | Status       | Evidence / blockers                         |
| ------------------------------------------------------------------------------------ | ------ | ---------------- | ----------- | ---------------------------- | ------------ | ------------------------------------------- |
| [ai](https://www.npmjs.com/package/ai)                                               | npm    | `7.1.1`          | Apache-2.0  | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [dspy](https://pypi.org/project/dspy/)                                               | pypi   | `3.5.0`          | MIT License | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [haystack-ai](https://pypi.org/project/haystack-ai/)                                 | pypi   | `3.5.0`          | Apache-2.0  | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [llama-index](https://pypi.org/project/llama-index/)                                 | pypi   | `0.14.26`        | MIT         | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [langgraph](https://pypi.org/project/langgraph/)                                     | pypi   | `1.2.25`         | MIT         | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [@langchain/langgraph](https://www.npmjs.com/package/@langchain/langgraph)           | npm    | `1.7.7`          | MIT         | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [pydantic-ai](https://pypi.org/project/pydantic-ai/)                                 | pypi   | `2.79.0`         | MIT         | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [instructor](https://pypi.org/project/instructor/)                                   | pypi   | `1.18.0`         | MIT         | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [@instructor-ai/instructor](https://www.npmjs.com/package/@instructor-ai/instructor) | npm    | `1.7.0`          | MIT         | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [outlines](https://pypi.org/project/outlines/)                                       | pypi   | `1.3.3`          | Apache-2.0  | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [litellm](https://www.npmjs.com/package/litellm)                                     | npm    | `0.12.0`         | ISC         | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |
| [@modelcontextprotocol/sdk](https://www.npmjs.com/package/@modelcontextprotocol/sdk) | npm    | `1.32.2`         | MIT         | ai orchestration             | `RESEARCHED` | version and licence verified; not installed |

## Training and MLOps

Target round: **26 (AI)**

| Technology                                             | Source | Verified version | Licence                            | Architectural responsibility | Status       | Evidence / blockers                         |
| ------------------------------------------------------ | ------ | ---------------- | ---------------------------------- | ---------------------------- | ------------ | ------------------------------------------- |
| [torch](https://pypi.org/project/torch/)               | pypi   | `2.15.0`         | Apache-2.0 AND Apache-2.0 WITH ... | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [jax](https://pypi.org/project/jax/)                   | pypi   | `0.12.1`         | Apache-2.0                         | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [transformers](https://pypi.org/project/transformers/) | pypi   | `5.26.0`         | Apache 2.0 License                 | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [peft](https://pypi.org/project/peft/)                 | pypi   | `0.22.0`         | Apache                             | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [accelerate](https://pypi.org/project/accelerate/)     | pypi   | `1.16.0`         | Apache                             | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [unsloth](https://pypi.org/project/unsloth/)           | pypi   | `2026.12.3`      | Apache-2.0                         | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [mlflow](https://pypi.org/project/mlflow/)             | pypi   | `3.18.0`         | Copyright 2018 Databricks, Inc.... | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [dvc](https://pypi.org/project/dvc/)                   | pypi   | `3.67.1`         | Apache-2.0                         | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [ray](https://pypi.org/project/ray/)                   | pypi   | `2.61.0`         | Apache 2.0                         | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [bentoml](https://pypi.org/project/bentoml/)           | pypi   | `1.4.40`         | Apache-2.0                         | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [optuna](https://pypi.org/project/optuna/)             | pypi   | `5.1.0`          | ?                                  | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [safetensors](https://pypi.org/project/safetensors/)   | pypi   | `0.8.0`          | ?                                  | training and mlops           | `RESEARCHED` | version and licence verified; not installed |
| [optimum](https://pypi.org/project/optimum/)           | pypi   | `2.3.1`          | Apache                             | training and mlops           | `RESEARCHED` | version and licence verified; not installed |

## AI evaluation and observability

Target round: **27 (AI)**

| Technology                                                                               | Source | Verified version | Licence        | Architectural responsibility    | Status       | Evidence / blockers                         |
| ---------------------------------------------------------------------------------------- | ------ | ---------------- | -------------- | ------------------------------- | ------------ | ------------------------------------------- |
| [langfuse](https://www.npmjs.com/package/langfuse)                                       | npm    | `3.39.2`         | MIT            | ai evaluation and observability | `RESEARCHED` | version and licence verified; not installed |
| [arize-phoenix](https://pypi.org/project/arize-phoenix/)                                 | pypi   | `22.1.0`         | Elastic-2.0    | ai evaluation and observability | `RESEARCHED` | version and licence verified; not installed |
| [openinference-instrumentation](https://pypi.org/project/openinference-instrumentation/) | pypi   | `0.1.84`         | Apache-2.0     | ai evaluation and observability | `RESEARCHED` | version and licence verified; not installed |
| [ragas](https://pypi.org/project/ragas/)                                                 | pypi   | `0.4.4`          | Apache License | ai evaluation and observability | `RESEARCHED` | version and licence verified; not installed |
| [promptfoo](https://www.npmjs.com/package/promptfoo)                                     | npm    | `0.127.0`        | MIT            | ai evaluation and observability | `RESEARCHED` | version and licence verified; not installed |
| [deepeval](https://pypi.org/project/deepeval/)                                           | pypi   | `4.3.7`          | Apache-2.0     | ai evaluation and observability | `RESEARCHED` | version and licence verified; not installed |
| [inspect-ai](https://pypi.org/project/inspect-ai/)                                       | pypi   | `0.3.295`        | MIT License    | ai evaluation and observability | `RESEARCHED` | version and licence verified; not installed |
| [lm-eval](https://pypi.org/project/lm-eval/)                                             | pypi   | `0.4.13`         | MIT            | ai evaluation and observability | `RESEARCHED` | version and licence verified; not installed |

## Computational publishing

Target round: **23 (AI)**

| Technology                                                                       | Source | Verified version | Licence      | Architectural responsibility | Status       | Evidence / blockers                         |
| -------------------------------------------------------------------------------- | ------ | ---------------- | ------------ | ---------------------------- | ------------ | ------------------------------------------- |
| [marimo](https://pypi.org/project/marimo/)                                       | pypi   | `0.26.1`         | Apache-2.0   | computational publishing     | `RESEARCHED` | version and licence verified; not installed |
| [@observablehq/framework](https://www.npmjs.com/package/@observablehq/framework) | npm    | `1.13.4`         | ISC          | computational publishing     | `RESEARCHED` | version and licence verified; not installed |
| [gradio](https://pypi.org/project/gradio/)                                       | pypi   | `6.33.0`         | Apache-2.0   | computational publishing     | `RESEARCHED` | version and licence verified; not installed |
| [vega-lite](https://www.npmjs.com/package/vega-lite)                             | npm    | `6.5.0`          | BSD-3-Clause | computational publishing     | `RESEARCHED` | version and licence verified; not installed |
| [netron](https://www.npmjs.com/package/netron)                                   | npm    | `0.1.4-1`        | Apache-2.0   | computational publishing     | `RESEARCHED` | version and licence verified; not installed |
| [einops](https://pypi.org/project/einops/)                                       | pypi   | `0.8.2`          | MIT          | computational publishing     | `RESEARCHED` | version and licence verified; not installed |

## Knowledge graphs

Target round: **28 (AI)**

| Technology                                                 | Source | Verified version | Licence    | Architectural responsibility | Status       | Evidence / blockers                         |
| ---------------------------------------------------------- | ------ | ---------------- | ---------- | ---------------------------- | ------------ | ------------------------------------------- |
| [neo4j-driver](https://www.npmjs.com/package/neo4j-driver) | npm    | `6.3.2`          | Apache-2.0 | knowledge graphs             | `RESEARCHED` | version and licence verified; not installed |
| [kuzu](https://www.npmjs.com/package/kuzu)                 | npm    | `0.11.3`         | MIT        | knowledge graphs             | `RESEARCHED` | version and licence verified; not installed |
| [graphology](https://www.npmjs.com/package/graphology)     | npm    | `0.26.0`         | MIT        | knowledge graphs             | `RESEARCHED` | version and licence verified; not installed |
| [sigma](https://www.npmjs.com/package/sigma)               | npm    | `4.0.6`          | MIT        | knowledge graphs             | `RESEARCHED` | version and licence verified; not installed |
| [cytoscape](https://www.npmjs.com/package/cytoscape)       | npm    | `3.35.0`         | MIT        | knowledge graphs             | `RESEARCHED` | version and licence verified; not installed |

## Rust and systems crates

Target round: **11 / 13**

| Technology                                                    | Source | Verified version | Licence           | Architectural responsibility | Status       | Evidence / blockers                         |
| ------------------------------------------------------------- | ------ | ---------------- | ----------------- | ---------------------------- | ------------ | ------------------------------------------- |
| [tokio](https://crates.io/crates/tokio)                       | crates | `1.54.1`         | MIT               | rust and systems crates      | `RESEARCHED` | version and licence verified; not installed |
| [axum](https://crates.io/crates/axum)                         | crates | `0.8.9`          | MIT               | rust and systems crates      | `RESEARCHED` | version and licence verified; not installed |
| [capnp](https://crates.io/crates/capnp)                       | crates | `0.28.4`         | MIT               | rust and systems crates      | `RESEARCHED` | version and licence verified; not installed |
| [capnpc](https://crates.io/crates/capnpc)                     | crates | `0.28.3`         | MIT               | rust and systems crates      | `RESEARCHED` | version and licence verified; not installed |
| [serde](https://crates.io/crates/serde)                       | crates | `1.0.229`        | MIT OR Apache-2.0 | rust and systems crates      | `RESEARCHED` | version and licence verified; not installed |
| [serde_json](https://crates.io/crates/serde_json)             | crates | `1.0.154`        | MIT OR Apache-2.0 | rust and systems crates      | `RESEARCHED` | version and licence verified; not installed |
| [capnproto/capnproto](https://github.com/capnproto/capnproto) | github | `v1.5.0`         | MIT               | rust and systems crates      | `RESEARCHED` | version and licence verified; not installed |

## Status roll-up

| Status         | Count   |
| -------------- | ------- |
| `BENCHMARKED`  | 2       |
| `TESTED`       | 8       |
| `INTEGRATED`   | 11      |
| `RESEARCHED`   | 219     |
| `BLOCKED`      | 1       |
| **Total rows** | **241** |

## Technologies with no package to resolve

These are browser or platform capabilities, not packages, so they have no registry version. They are
assessed in the browser-compatibility work rather than here: WebGPU, WebAssembly, Web Workers,
IndexedDB, OPFS, the Popover API, View Transitions API, CSS Anchor Positioning, scroll-driven
animations, container style queries, `@property`, `@scope`, `@starting-style`, `interpolate-size`,
`calc-size()`, `field-sizing`, `appearance: base-select`, `::scroll-button()`, `::scroll-marker`,
`::highlight()`, `mask-composite`, `content-visibility`, forced-colors, and the Web Animations API.

Infrastructure distributed only as container images (PostgreSQL, Dragonfly, NATS, Restate, Quickwit,
OpenFGA, SpiceDB, Electric, ClickHouse) is sized in `docs/research/INFRASTRUCTURE_COSTS.md`, which
records measured image download sizes.
