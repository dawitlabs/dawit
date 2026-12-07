# Decisions

Architecture decisions live as individual records in `docs/adr/`, numbered and dated:

| ADR                                                   | Decision                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------- |
| [0001](adr/0001-static-first-with-islands.md)         | Static-first rendering with reactive islands                        |
| [0002](adr/0002-pnpm-workspace-with-catalog.md)       | pnpm workspace with a version catalog                               |
| [0003](adr/0003-contrast-as-a-build-gate.md)          | Contrast is a build gate, not a review step                         |
| [0004](adr/0004-typescript-6-not-7.md)                | Pin TypeScript to 6.0.3                                             |
| [0005](adr/0005-rolldown-is-already-native.md)        | Use Vite 8's bundled Rolldown and Lightning CSS                     |
| [0006](adr/0006-unified-not-satteri.md)               | Opt into unified instead of Astro 7's default processor             |
| [0007](adr/0007-check-svelte-separately.md)           | Run svelte-check alongside astro check                              |
| [0008](adr/0008-vendor-the-fonts.md)                  | Vendor the Geist font files                                         |
| [0009](adr/0009-postgres-as-sole-authority.md)        | PostgreSQL is the only authoritative store                          |
| [0010](adr/0010-no-motion-library-on-public-pages.md) | No animation library on a public page                               |
| [0011](adr/0011-cover-objects-are-content.md)         | A cover object is content, declared in frontmatter and drawn in CSS |
| [0012](adr/0012-code-wraps-it-does-not-scroll.md)     | Code wraps; it does not scroll                                      |

Traps and platform behaviour that cost time are in [`gotchas.md`](gotchas.md).
