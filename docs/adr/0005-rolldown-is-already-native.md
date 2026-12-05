# 0005. Use Vite 8's bundled Rolldown and Lightning CSS, not the opt-in packages

Date: 2026-12-05. Status: accepted.

## Context

Rolldown has been adopted through the `rolldown-vite` package, and Lightning CSS has historically been
an opt-in alternative to PostCSS. Both appear in the directive as technologies to integrate, which
reads as "install these packages".

## Decision

Neither package is installed. Vite 8.4.1 depends on `rolldown: ~1.3.4` and `lightningcss: ^1.33.0`
directly, so both are already present through Astro. Lightning CSS is activated by configuration:
`css.transformer: "lightningcss"` and `build.cssMinify: "lightningcss"`, with explicit browser targets.

## Consequences

Installing `rolldown-vite` would have been a **downgrade**: it pins `rolldown 1.0.0-beta.53` while
Vite 8 ships `1.3.4`. The opt-in package exists for Vite 7 users and is the wrong choice on Vite 8.

Verified on disk rather than inferred: `@rolldown/binding-linux-x64-gnu` and `-musl` are both present
at 1.3.4, 22 MB each. Lightning CSS compresses 18.3 kB of authored CSS to 4.3 kB over the wire and
downlevels nesting for the configured targets.

This is the general lesson for the remaining ~220 technologies, and the reason the accountability
matrix separates `RESEARCHED` from `INTEGRATED`: **check whether a technology is already present
transitively before adding a dependency for it.** Installing a package is not integration, and
sometimes integration requires no installation at all.
