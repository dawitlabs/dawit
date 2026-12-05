# Round 01: foundation, tooling, design tokens, reading experience

Date: 2026-12-05. Verdict: **complete, with four items explicitly blocked on Dawit.**

## What was built

A static publishing pipeline that serves a readable, accessible article, and the quality
infrastructure to keep it that way. Two workspace packages, nine gates, 241 technologies accounted
for, and the architecture documentation for everything that comes later.

## Measured results

Every number was produced by running something. Commands and logs, not recollection.

| Gate                                                | Result                              |
| --------------------------------------------------- | ----------------------------------- |
| `pnpm lint` (oxlint 1.96.0)                         | **EXIT 0**                          |
| `pnpm fmt:check` (oxfmt 0.81.0)                     | **EXIT 0**, 74 files                |
| `pnpm typecheck` (tsc + astro check + svelte-check) | **0 errors, 0 warnings**, 733 files |
| `pnpm build` (astro 7.4.14)                         | **EXIT 0**, 5 pages                 |
| `pnpm test` (vitest 5.1.2)                          | **44 passed**, 2 files              |
| `pnpm size` (size-limit 14.3.0)                     | **15.46 kB JS**, 3.98 kB CSS gzip   |
| `pnpm deps:validate` (dependency-cruiser 18.9.0)    | **0 violations**, 18 modules        |
| `pnpm knip` (knip 6.51.1)                           | **0 unused**                        |
| `pnpm test:e2e` (Playwright 1.65.2)                 | **34 passed, 4 skipped, 0 failed**  |

`pnpm verify` chains all nine with `&&`, so a failure anywhere stops the chain and the exit code is
the gate.

### Performance, lab-measured

| Metric                         | Measured            | Budget                |
| ------------------------------ | ------------------- | --------------------- |
| JavaScript, gzip               | 15.46 kB            | 100 kB (84.5% unused) |
| CSS, gzip                      | 3.98 kB             | 30 kB                 |
| LCP (localhost)                | 244 ms              | <1000 ms local        |
| CLS                            | 0                   | <=0.1                 |
| Requests                       | 8                   | <=12                  |
| Total transfer                 | 148,797 B           | -                     |
| Build                          | 7.794 s +/- 0.195 s | -                     |
| Build peak RSS                 | 455.3 MiB           | -                     |
| Dev server, cold to first page | 10.5 s              | -                     |

**The finding that matters: fonts are 81% of an article page** (120,564 of 148,797 bytes). Every other
part of the budget is comfortable. Subsetting is the first move in the performance round, and it
displaces further JavaScript work, which would move 11.5% of the payload at best.

**Vite 8 `bundledDev` is slower here, not faster**: 12.1 s cold against 10.5 s standard, 8.4 s warm
against 8.0 s. Caveat stated plainly: three runs each, and the spread on 2 cores is wide enough that
the warm difference is inside the noise. It stays behind a flag, off by default. HMR latency was not
measured, which is where the mode might still win.

### Accessibility

0 axe-core violations across 3 routes x 2 themes, WCAG 2.0/2.1/2.2 A and AA. 30 contrast pairs
measured, 0 failures. 44px minimum targets verified. Heading order verified. Full article content
verified readable with JavaScript disabled (917 words).

## Technology accountability

241 rows in `docs/research/TECHNOLOGY_MATRIX.md`. Every version and licence resolved from npm, PyPI,
crates.io, GitHub or Docker Hub on 2026-12-05.

| Status        | Count |
| ------------- | ----- |
| `BENCHMARKED` | 2     |
| `TESTED`      | 8     |
| `INTEGRATED`  | 11    |
| `RESEARCHED`  | 219   |
| `BLOCKED`     | 1     |

219 of 241 are `RESEARCHED`, which means version, licence and architectural role verified and nothing
installed. That ratio is the honest state of a round-one repository, and inflating it would have been
the easiest lie available.

## Bugs found in my own work

Listed because a round report that only contains successes is not a report.

1. **`astro check` does not type-check `.svelte` files.** It exited 0 with `const bad: Theme = 42;` in
   a component. Every line of Svelte was unchecked behind a green gate. Fixed by adding `svelte-check`,
   which caught it immediately.
2. **A 428px horizontal overflow at 390px and 375px.** Diagnosed by measurement: a table 408px wide in
   a 335px column, not the code blocks I first assumed. Fixed with a rehype plugin.
3. **Keyboard-inaccessible scrollable regions.** A region that scrolls with nothing focusable inside
   fails WCAG 2.1.1. Tables and `<pre>` now get `tabindex="0"` and a visible focus ring.
4. **`oxlint` was not actually clean.** I reported EXIT 0 earlier in the round; adding the `import`
   plugin to `.oxlintrc.json` for an unrelated CSS exemption enabled rules that were never re-run.
   Six real errors were sitting there. All fixed at the source, none by disabling a rule.
5. **A runtime bug the lint gate caught.** Converting `fast-check` to named imports left one
   line-broken `fc\n  .tuple(` reference behind, so `fc` was undefined. The unused-import error was
   the only reason it surfaced before a test run.
6. **Three test races, all the same mistake.** The theme-toggle test clicked a button that was visible
   but not yet hydrated; it then read `data-theme` before a View Transition callback had written it;
   the skip-link test read a bounding box mid-transition. Each waited for an earlier event than the
   one it asserted. All three now wait for the asserted effect.
7. **`geist` pulled Next 16.5.0, React and React DOM** for two font files. Vendored the fonts; 858 MB
   / 409 packages became 411 MB / 392 packages.
8. **A stale comment.** `scales.ts` still said the fonts came from the npm package after I removed it.
9. **A doc referenced a script that does not exist** (`pnpm deadcode`; the script is `pnpm knip`), and
   `knip.json` pointed at TypeScript benchmark entry points that were never written.

## Gates proven, not assumed

Each was made to fail before being trusted:

- `svelte-check` caught an injected type error that `astro check` passed. Red, then green.
- `knip` flagged an injected unused export, then the file was restored byte-identical and verified.
- `oxlint` caught two mutating `Array#sort` calls on a possibly-cached array, and the undefined `fc`.
- The contrast tests found a **directive-specified colour that fails AA**: dark `fg-muted` `#737373`
  measures 4.01:1 on `#101010`. Replaced with a derived `#8F8F8F` at 5.88:1 and documented.

## Platform findings

**Astro 7 always daemonises `astro dev` and `astro preview`.** Verified under a pty: it still
backgrounds itself, emits JSON and appends `--json` to its own argv. This broke the dev benchmark
(which leaked three servers) and Playwright's `webServer` (`exited early` while the daemon ran fine).
Fixed with a foreground wrapper plus an unconditional `globalTeardown`, because a wrapper killed with
SIGKILL cannot clean up after itself. Full list in `docs/gotchas.md`.

## Deliberately not done

- **No `/about` page or homepage biography.** Both need facts about a real person that cannot be
  inferred from a repository. Writing them would be inventing a professional history, which the
  positioning directive forbids most directly of anything in it.
- **No projects section in navigation.** The route is built; it stays hidden until real projects exist.
  An empty state saying "coming soon" is worse than no section.
- **No newsletter form.** A subscribe box that posts nowhere lies to the reader. It ships with its
  backend.
- **No deployment, no domain change, no paid resource.** All require authorization. Note that
  `dawit.dev` already resolves to an existing project, so the deployment round starts by establishing
  what currently serves it rather than assuming it is free.
- **No container image pulled.** Compose profiles are written and validate (`docker compose config`
  exits 0, ten profiles resolve); the first pull is Round 04. Measured cost of the full set: 516 MB,
  about 12.5 minutes on this connection.
- **No CI workflow.** Writing one for a repository with no remote and no commits is writing fiction.

## Blocked on Dawit

| Item                            | Needed                                                                      |
| ------------------------------- | --------------------------------------------------------------------------- |
| `/about`, homepage introduction | His own words: what he builds, what he is learning, what the writing is for |
| Deployment and domain           | Authorization, plus establishing what serves `dawit.dev` today              |
| Any paid resource               | Authorization, with the price read from the provider first                  |
| Projects content                | Real projects                                                               |

## Verdict

Round 01 is complete. Nine gates pass, every measurement in this document came from a command, and
the two things a reader actually needs, the article text and the ability to read it in any theme at
any width with a keyboard, are verified rather than asserted.

The honest weakness is proportion: 219 of 241 technologies have been researched and not run, so almost
all of the architecture in `docs/architecture/` is a design that has never met a running service.
Those documents say so on every diagram.
