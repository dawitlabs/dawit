# Technology research

## Method, and its limits

241 technologies were resolved against their registries on 2026-12-05: npm, PyPI, crates.io, GitHub
releases and Docker Hub. For each, the current version and licence were read from the source of truth.
Results are in `TECHNOLOGY_MATRIX.md`.

**What that does and does not establish.** It establishes that every technology named in the
directives exists, under the name given, at a version that can be verified, with a known licence. It
does not establish that any of them works for this use case. Deep evaluation happened only for the
technologies Round 01 actually used, and the matrix marks the other 219 as `RESEARCHED` for exactly
that reason.

Nothing in the version or licence columns is from memory. This matters because the failure mode is
specific and quiet: registry APIs order versions lexically, so reading the end of a `versions` array
reports `9.9.0` as newer than `9.19.1`. Everything here is sorted by semver or read from a
`max_stable_version` / `releases/latest` field.

## Findings that changed the build

### Rolldown and Lightning CSS are already in the tree

Vite 8.4.1 depends on `rolldown ~1.3.4` and `lightningcss ^1.33.0` directly. The `rolldown-vite`
package pins `rolldown 1.0.0-beta.53`, so adopting it on Vite 8 is a downgrade. Two technologies were
integrated by configuration and zero packages were installed. See ADR 0005.

### TypeScript 7 is incompatible with the Astro toolchain

`@astrojs/svelte`, `@astrojs/check` and `svelte-check` all declare `^5.x || ^6.x`. Pinned 6.0.3. See
ADR 0004.

### Astro 7's default Markdown processor changed

Sätteri (`@astrojs/markdown-satteri ^0.4.10`) is the default and does not run unified plugins.
`@astrojs/markdown-remark` is the opt-in. Found by the build failing. See ADR 0006.

### Electric moved organisation

`@electric-sql/client` and `@electric-sql/pglite` are published under the `neondatabase` GitHub
organisation now, not `electric-sql`. Worth knowing before filing an issue against the wrong repo.

### Licences that affect decisions

Checked rather than assumed, and two came out against my expectation:

| Technology            | Licence                | Why it matters                                                                                                                 |
| --------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `libvips`             | **LGPL-2.1**           | Already in the tree via sharp, which links it as a shared library. Fine as used; not fine to statically vendor without thought |
| `grafana/k6`          | **AGPL-3.0**           | Fine as an external load-testing binary. Do not vendor or embed                                                                |
| `quickwit`            | Apache-2.0             | I expected AGPL. Checking changed the answer                                                                                   |
| `posthog-js`          | `(Apache-2.0 AND MIT)` | Dual, not single                                                                                                               |
| `serde`, `serde_json` | `MIT OR Apache-2.0`    | Standard Rust dual licensing                                                                                                   |
| Geist fonts           | SIL OFL 1.1            | Permits the redistribution that vendoring relies on                                                                            |

One technology could not be resolved: `mlc-llm` is not on PyPI under that name. It is recorded as
unresolved rather than given a plausible version.

## Already present, which is a head start

Found by reading the installed tree rather than planning:

| Technology                    | Version | Arrived via                |
| ----------------------------- | ------- | -------------------------- |
| `sharp`                       | 0.35.6  | Astro image handling       |
| `libvips` binding             | 1.3.5   | sharp                      |
| `unified`, `remark`, `rehype` | current | `@astrojs/markdown-remark` |
| `shiki`                       | current | Astro syntax highlighting  |
| `zod`                         | 4.6.7   | Astro content collections  |
| `rolldown`                    | 1.3.4   | Vite 8                     |
| `lightningcss`                | 1.33.0  | Vite 8                     |

The media round starts with sharp and libvips already installed and working. The content round starts
with the full unified ecosystem available.

## Depth of evaluation, per subsystem

Honest about where the thinking actually is:

| Subsystem                       | Depth reached                                                                            |
| ------------------------------- | ---------------------------------------------------------------------------------------- |
| Rendering, build, CSS tooling   | **Integrated and benchmarked.** Compatibility read from metadata, gates mutation-tested  |
| Testing and quality             | **Integrated and tested.** Nine gates run; each was made to fail before being trusted    |
| Design tokens                   | **Integrated and tested.** 30 contrast pairs measured, one directive value found failing |
| Data, events, durable execution | Architecture designed, contracts written, **nothing installed**                          |
| Authorization                   | Two candidates (OpenFGA, SpiceDB) with a comparison profile. Not installed               |
| Search                          | Split decided: Tantivy for articles, Quickwit for operations. Not installed              |
| Analytics and intelligence      | Pipeline shape decided, privacy constraints written. Not installed                       |
| AI subsystem                    | Roles assigned, safety constraints written. **Nothing installed, no model downloaded**   |

## What research cannot answer

Four questions require running the thing, and none has been run:

1. Whether PostgreSQL, NATS, Restate, OpenFGA and Electric can usefully coexist on 2 cores.
2. Whether Electric's shape filtering is expressive enough for the authorization model.
3. Whether Tantivy's ranking is good enough to justify a separate service over PostgreSQL full-text.
4. Whether any local inference is viable on an i5-6300U with no GPU. This one is doubtful, and the
   AI rounds should expect to answer "no, use hosted inference with authorization" rather than assume
   browser-native AI is free.

Each is scheduled as an experiment in the round that needs it, not answered here.
