# 0004. Pin TypeScript to 6.0.3

Date: 2026-12-05. Status: accepted.

## Context

TypeScript 7.0.2 is the current release. The instinct on a greenfield project is to take the newest
version.

## Decision

Pin `typescript: "6.0.3"` in the catalog.

## Consequences

This is not caution, it is a compatibility fact read from installed package metadata:

| Package                 | Declared peer range  |
| ----------------------- | -------------------- |
| `@astrojs/svelte` 9.1.6 | `^5.3.3 \|\| ^6.0.0` |
| `@astrojs/check` 0.9.12 | `^5.0.0 \|\| ^6.0.0` |
| `svelte-check` 4.7.9    | `^5.0.0 \|\| ^6.0.0` |

7.x is outside every one of them. Installing it would mean three packages running against a compiler
they do not support, and the type checker is the tool least worth gambling on.

The pin carries its reason inline in `pnpm-workspace.yaml`, so the next person to try bumping it
finds out why in the file rather than by breaking the build. Revisit when the Astro toolchain widens
its peer ranges.

Strictness was not traded away for the older version: `strict`, `exactOptionalPropertyTypes`,
`noUncheckedIndexedAccess` and `verbatimModuleSyntax` are all on. `exactOptionalPropertyTypes`
immediately rejected passing `Date | undefined` into an `updatedAt?: Date` field, which was fixed by
widening the property to `?: Date | undefined` rather than by relaxing the flag.
