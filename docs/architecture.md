# Architecture catalogue

Every architectural capability considered for this blog, with a verdict and where it actually
lives. The point of the catalogue is to decide once and record it, so a capability is not built
twice and not built early.

Verdicts: **in place** (working, with a path), **partial** (exists, incomplete), **blocked**
(waiting on something), **gap** (missing and worth fixing), **not needed** (no input it could act
on at this size).

Last reviewed 2026-12-03 against 4 published posts, no deployment, no database.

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
| Backup System                                           | gap               | see Versioning                                                      |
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

| Discipline                                                                | Verdict    | Where                                                              |
| ------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------ |
| Architecture Decision Records                                             | in place   | `docs/decisions.md` and this file                                  |
| Data Governance                                                           | in place   | GPC and DNT honoured; no registry parameter holds identifying data |
| Regression Testing                                                        | partial    | 12 unit tests, 1 e2e; Storybook story tests cannot start           |
| Performance Budgets                                                       | gap        | the build already prints chunk sizes; nothing asserts them         |
| Disaster Recovery                                                         | gap        | see Versioning                                                     |
| RFCs, API Contracts, SLOs, Threat Modeling, Chaos, Load, Contract testing | not needed | solo project, no consumers, no traffic                             |

## The one real gap

**This directory is not a git repository.** `git rev-parse` fails.

That single fact is why Versioning, Backup System, Publishing pipeline and Disaster Recovery are
all missing, and it is the cheapest fix in this entire catalogue:

```sh
git init && git add -A && git commit -m "feat: editorial blog with URL parameter engine"
```

`.gitignore` already excludes `.env` and keeps `.env.example`, so the first commit is safe to make.
Four capabilities from four different sections of the catalogue resolve in one command. A
deployment pipeline and security scanning then become possible, because both need a repository to
run against.
