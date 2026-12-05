# Compatibility matrix

Compatibility claims here were produced by reading installed package metadata, running the toolchain,
or deliberately breaking something and observing the result. Where a claim is an inference rather than
an observation, it says so.

Verified on 2026-12-05 against Node 26.12.0, pnpm 10.26.0, Bun 1.4.4 on Linux 7.2.15 x86_64.

## Confirmed compatible

| A                     | B                           | Constraint                                | How it was verified                                                       |
| --------------------- | --------------------------- | ----------------------------------------- | ------------------------------------------------------------------------- |
| Astro 7.4.14          | Vite 8.4.1                  | `astro` depends on `vite: ^8.4.0`         | Read `dependencies` in the installed package                              |
| Astro 7.4.14          | Rolldown 1.3.4              | `astro` depends on `rolldown: ~1.3.4`     | Read `dependencies`; binaries present on disk                             |
| Vite 8.4.1            | Lightning CSS 1.33.0        | `vite` depends on `lightningcss: ^1.33.0` | Read `dependencies`; `cssMinify: "lightningcss"` builds clean             |
| @astrojs/svelte 9.1.6 | Astro 7, Svelte 5.60.2      | peers `astro ^7.0.0`, `svelte ^5.43.6`    | Read `peerDependencies`; island hydrates and passes 33 browser assertions |
| Astro 7.4.14          | Node 26.12.0                | `engines.node >= 22.23.4`                 | Build and dev server both run                                             |
| Vite 8.4.1            | Node 26.12.0                | `engines.node ^20.19.0 \|\| >=22.12.0`    | Build runs                                                                |
| Bun 1.4.4             | TypeScript source execution | none declared                             | `bun run src/build-css.ts` emits the token stylesheet                     |
| zod 4.6.7             | Astro content collections   | Astro depends on `zod ^4.6.7`             | Direct import type-checks; pnpm resolves one deduped instance             |
| Lightning CSS         | CSS nesting downlevel       | targets below Firefox 117                 | Nesting compiled away; output verified in `dist/_astro/*.css`             |
| Playwright 1.65.2     | Chromium 1255 (cached)      | none                                      | 33 tests pass, no browser download needed                                 |

## Confirmed incompatible or blocked

| Technology                              | Blocked against                                     | Evidence                                                                                                                                   | Resolution                                                                              |
| --------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| TypeScript 7.0.2                        | `@astrojs/svelte`, `@astrojs/check`, `svelte-check` | All three declare `typescript: ^5.x \|\| ^6.x`. 7.x is outside every range                                                                 | Pinned TypeScript 6.0.3. See `docs/adr/0004-typescript-6-not-7.md`                      |
| `rolldown-vite` 7.3.1                   | This project                                        | Pins `rolldown 1.0.0-beta.53` while `vite@8.4.1` ships `~1.3.4`                                                                            | Not adopted. Using it would downgrade the bundler                                       |
| `@vitejs/devtools` 0.9.1                | Vite 8.4.1                                          | Vite declares the peer as `^0.7.1 \|\| ^0.8.0`; 0.9.1 is outside it                                                                        | If adopted, pin 0.8.3. Not installed in Round 01                                        |
| `markdown.rehypePlugins`                | Astro 7 default processor                           | Astro 7 defaults to Sätteri (`@astrojs/markdown-satteri ^0.4.10`), which does not run unified plugins. Build failed with an explicit error | Installed `@astrojs/markdown-remark` and set `processor: unified({...})`                |
| `markdown.gfm` / `markdown.smartypants` | Astro 7                                             | Deprecation warning on every build                                                                                                         | Removed. Both default to `true`; GFM tables and curly quotes verified present in output |

## Gate coverage, measured rather than assumed

This is the most consequential finding of the round.

| Gate                   | Covers                    | Does NOT cover              | How established                                                                         |
| ---------------------- | ------------------------- | --------------------------- | --------------------------------------------------------------------------------------- |
| `astro check`          | `.astro`, `.ts`           | **`.svelte` files**         | Injected `const bad: Theme = 42;` into `ThemeToggle.svelte`. `astro check` exited **0** |
| `svelte-check`         | `.svelte`, `.ts`          | `.astro` templates          | The same injected error produced `Type '42' is not assignable to type 'Theme'`          |
| `oxlint`               | `.ts`, `.js`              | `.astro`, `.svelte`, `.css` | Caught two mutating `Array#sort` calls; silent on Svelte and CSS                        |
| `tsc -p tsconfig.json` | root `tests/`, `tooling/` | workspace packages          | Separate project; workspace packages check themselves                                   |

`apps/web`'s `typecheck` script therefore runs **both** `astro check` and `svelte-check`. Running only
the first left every line of Svelte unchecked while reporting success.

## Platform notes

- **Astro 7 backgrounds `astro dev`.** With a non-TTY stdout it daemonises, emits JSON, and manages a
  lock file; `astro dev stop` / `status` / `logs` control it. Any script expecting a foreground process
  with a `ready in` line will hang and then leak a server. The benchmark harness was rewritten for this.
- **Rolldown ships both libc variants.** `@rolldown/binding-linux-x64-gnu` and `-musl` are both
  installed, 22 MB each, so 44 MB of native binary where one would do.
- **sharp 0.35.6 and libvips 1.3.5 are already in the tree** as Astro image dependencies, which is a
  head start on the media round. libvips is **LGPL-2.1**; sharp links it as a shared library.
- **k6 is AGPL-3.0.** Fine as an external load-testing binary, worth knowing before vendoring anything.
- **`geist` declares a peer on `next`.** With `auto-install-peers=true` that pulled Next 16.5.0, React
  and React DOM into the store for a font package. The two font files are now vendored into
  `apps/web/public/fonts` under the OFL and the dependency is gone; `auto-install-peers` is now `false`.

## Not yet verified

Stated plainly so none of it is mistaken for a result: nothing in the data, events, durable execution,
edge, search, analytics, authorization, media, intelligence or AI subsystems has been installed or run.
No container image has been pulled. No claim about their interoperability is made anywhere in this
repository.
