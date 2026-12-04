# Architecture catalogue

Every architectural capability considered for this blog, with a verdict and where it actually
lives. The point of the catalogue is to decide once and record it, so a capability is not built
twice and not built early.

Verdicts: **in place** (working, with a path), **partial** (exists, incomplete), **blocked**
(waiting on something), **gap** (missing and worth fixing), **not needed** (no input it could act
on at this size).

Last reviewed 2026-12-04 against 4 published posts, no deployment, no database.

## 1. Building blocks

| Block                                                                                | Verdict    | Where                                                 |
| ------------------------------------------------------------------------------------ | ---------- | ----------------------------------------------------- |
| Engines                                                                              | in place   | `src/lib/url-params.ts`                               |
| Systems                                                                              | in place   | `@theme` block in `src/routes/layout.css`             |
| Pipelines                                                                            | in place   | mdsvex plugin chain in `vite.config.ts`               |
| Controllers                                                                          | in place   | `+page.ts` and `+server.ts` load and request handlers |
| Registries                                                                           | in place   | `PARAMS` in `src/lib/url-params.ts`                   |
| Middleware                                                                           | in place   | `src/hooks.server.ts`                                 |
| Adapters                                                                             | in place   | `@sveltejs/adapter-auto`                              |
| Stores                                                                               | in place   | `sessionStorage` via `src/lib/attribution.ts`         |
| Resolvers                                                                            | in place   | `findPost` and `postComponent` in `src/lib/posts.ts`  |
| Validators                                                                           | in place   | `normalize()` in `src/lib/url-params.ts`              |
| Compilers                                                                            | in place   | mdsvex                                                |
| Policies                                                                             | partial    | only `cache-control: no-store` on `/health`           |
| Gateways, Workers, Services, Managers, Providers, Schedulers, Orchestrators, Brokers | not needed | one deployable, no async work, no services to front   |

Eleven of the twenty already exist. They were never named as such, which is the usual reason a team
builds a second one.

## 2. Pipelines

| Pipeline                                  | Verdict    | Note                                                            |
| ----------------------------------------- | ---------- | --------------------------------------------------------------- |
| Content processing                        | in place   | mdsvex with 17 plugins, already configured                      |
| Performance optimization                  | in place   | Vite build; largest chunk 52 kB, 20 kB gzipped                  |
| Image processing                          | partial    | `@sveltejs/enhanced-img` is installed and no post uses an image |
| Publishing                                | gap        | see Versioning below                                            |
| Deployment                                | gap        | no `.github/workflows`                                          |
| Security scanning                         | gap        | needs a deployment pipeline to run in                           |
| Analytics, Email delivery                 | blocked    | both need a database                                            |
| Search indexing                           | not needed | 4 posts; revisit around 20                                      |
| Video, Data ingestion, AI, Data retention | not needed | no media, no external sources, nothing stored server side       |

## 3. Platform-wide systems

| System                                                  | Verdict           | Where                                                               |
| ------------------------------------------------------- | ----------------- | ------------------------------------------------------------------- |
| Design System                                           | in place          | `src/routes/layout.css`                                             |
| Design Token System                                     | in place          | same file; type roles carry size, line height and tracking together |
| Template System                                         | in place          | SvelteKit layouts                                                   |
| Plugin System                                           | in place          | mdsvex and Vite plugin chains                                       |
| Configuration System                                    | in place          | `src/lib/site.ts` and `vite.config.ts`                              |
| Error Recovery System                                   | in place          | `src/routes/+error.svelte`                                          |
| Documentation System                                    | in place          | `docs/`                                                             |
| Dependency System                                       | in place          | `bun.lock`                                                          |
| Localization System                                     | in place, unused  | Paraglide, four locales wired, blog is English only                 |
| Component System                                        | partial           | Storybook 11 with one real component                                |
| Observability System                                    | partial           | `/health` only; no error tracking                                   |
| Migration System                                        | installed, unused | Drizzle, with no database to migrate                                |
| Backup System                                           | partial           | git history only; no remote, so one disk is still one copy          |
| Permission, Event, Notification, Feature Flag, Feedback | not needed        | no users, no modules to decouple                                    |

## 4. Gateways

None needed. Every one of the ten fronts a service this project does not have. A gateway in front
of a single static site is a hop that can fail.

## 5. Infrastructure

| Component       | Verdict    | Note                                                                                                       |
| --------------- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| Health Checker  | in place   | `/health` reports resolved post count                                                                      |
| CDN             | host's     | Vercel, once deployed                                                                                      |
| Secrets Vault   | partial    | `.env`, correctly ignored by `.gitignore`                                                                  |
| Rate Limiter    | not needed | no write endpoint exists; required the day one does                                                        |
| Connection Pool | not needed | no database                                                                                                |
| The other 13    | not needed | load balancers, queues, locks, failover and replication all presuppose scale and state this has neither of |

## 6. Frontend infrastructure

The most relevant section, and mostly already satisfied by the framework.

| Component                                                             | Verdict    | Where                                                                                   |
| --------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------- |
| Navigation Coordinator                                                | in place   | SvelteKit router                                                                        |
| Scroll Manager                                                        | in place   | SvelteKit scroll restoration                                                            |
| Hydration Manager                                                     | in place   | SvelteKit                                                                               |
| State Manager                                                         | in place   | Svelte 5 runes                                                                          |
| Error Boundary                                                        | in place   | `src/routes/+error.svelte`                                                              |
| Responsive Layout Resolver                                            | in place   | the clamp scale, one 375px to 1440px range                                              |
| Accessibility Announcer                                               | in place   | SvelteKit's `#svelte-announcer`, `aria-live="assertive"`, confirmed in the build output |
| Focus Manager                                                         | partial    | `:focus-visible` outline only; no focus trap because there is no overlay                |
| Font Loader                                                           | partial    | Google Fonts with `preconnect` and `display=swap`; not self hosted                      |
| Resource Scheduler                                                    | partial    | `data-sveltekit-preload-data="hover"`                                                   |
| Interaction Tracker                                                   | partial    | entry context captured by the URL engine; nothing measures reading                      |
| Motion Controller                                                     | gap        | `--ease-out-expo` is defined and nothing uses it                                        |
| Gesture, Viewport Observer, Overlay, Virtualizer, Shortcut, Clipboard | not needed | no gestures, modals, long lists or shortcuts                                            |

## 7. Disciplines

| Discipline                                                                | Verdict    | Where                                                                     |
| ------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------- |
| Architecture Decision Records                                             | in place   | `docs/decisions.md` and this file                                         |
| Data Governance                                                           | in place   | GPC and DNT honoured; no registry parameter holds identifying data        |
| Regression Testing                                                        | partial    | 13 unit tests pass; browser project blocked, Storybook tests cannot start |
| Performance Budgets                                                       | gap        | the build already prints chunk sizes; nothing asserts them                |
| Disaster Recovery                                                         | partial    | recoverable to the last commit; nothing off this machine                  |
| RFCs, API Contracts, SLOs, Threat Modeling, Chaos, Load, Contract testing | not needed | solo project, no consumers, no traffic                                    |

## What closed on 2026-12-04

**The repository now exists.** `git init`, identity set to `dawitlabs <dawitworkujima@gmail.com>`,
five commits, `.env` confirmed ignored before the first one. Versioning is in place; Backup and
Disaster Recovery move to partial, because a local repository with no remote is still a single
disk.

Three defects were found and fixed in the same pass:

1. **The prose in three of the four posts was mechanically broken.** Every possessive `X's` had
   been flattened to `X is`: "somebody else is unfinished work", "the provider is own limit", "the
   file is working tree content", "in a virtualenv is `bin/`". Seven sites across three files, one
   of them the `pathspec-commits` frontmatter summary, which renders on the index, in the post
   lede, in the RSS description, in the meta description and in the JSON-LD. Zero apostrophes
   existed in any post body; the four straight quotes per file were the frontmatter dates. Fixed,
   and `ses-sendrawemail` was undamaged.

2. **`--color-ink-faint` failed WCAG 2.2 AA.** `oklch(19% 0 0 / 0.45)` over `--color-paper` is
   `#939393` on `#fafafa`, which measures 2.97:1, below both the 4.5:1 body threshold and the
   3:1 large-text one. It carried all eleven small-text usages on the site. Raised to `0.6`
   (4.76:1). Recorded in `decisions.md` with the arithmetic.

3. **`bun run lint` exited 1 on a clean checkout.** Prettier failed on 35 files, which
   short-circuited the `&&` and hid 17 ESLint errors underneath: nine `no-navigation-without-resolve`,
   a floating `replaceState` promise, an unexplained `{@html}`, a `no-control-regex`, two
   `.storybook` parsing errors and three dead symbols. All cleared. Both gates now exit 0:
   `svelte-check` reports 0 errors across 1944 files.

## The gaps that remain, in order

| Gap                                     | Why it matters                                                                                                                                                                                                                 | Cost                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| No git remote                           | one disk is one copy; nothing survives this machine                                                                                                                                                                            | minutes                |
| No deployment                           | the site has never been served to anyone                                                                                                                                                                                       | hours                  |
| Browser test project cannot run         | `chromium_headless_shell` is not downloaded, so component tests and the one e2e test are unverifiable                                                                                                                          | one ~130 MB download   |
| No dark theme                           | `theme` is in the URL registry and in the brief, and nothing reads it                                                                                                                                                          | half a day             |
| Presentation parameters are inert       | `decisions.md` claims `lang`, `theme`, `view`, `mode` and `highlight` "change what renders"; nothing reads any of them                                                                                                         | varies by parameter    |
| Scaffold still on disk                  | `src/stories/*` (Storybook's own template), `src/lib/vitest-examples/*`, `src/routes/demo/better-auth/*`, which imports a database client that throws on an unset `DATABASE_URL`, so the route 500s and `robots.txt` allows it | an hour                |
| Fonts are third-party                   | Newsreader and Inter load from `fonts.googleapis.com`: a render-blocking request and every visitor's IP to Google, on a site whose own code honours GPC and DNT                                                                | an hour                |
| 17 mdsvex plugins, almost none consumed | `toc`, `citations`, `references`, `figures`, `embeds`, `tabs`, `steps`, `diagram` and `callouts` all run on every build; the posts use headings, code fences and bold                                                          | measure before cutting |
| No performance baseline                 | nothing has been built or measured, so every performance claim in this file is unverified                                                                                                                                      | an hour, needs a port  |
