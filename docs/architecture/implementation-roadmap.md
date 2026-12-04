# Implementation roadmap

Derived from the Round 00 baseline, 2026-12-04. Ordered by value per unit of effort, not by the
order the directive lists its sections.

**Round 01 is implemented, verified and deployed, 2026-12-04.** Its results are in
`docs/verification/round-01-report.md` and `round-01-ledger.json`; the per-item outcomes are marked
below. It is live on `dawit.dev` as `dpl_FW3Y1u8jJBzybXD2pm4Ng6KuwLSU`, so the three findings whose
symptoms lived in production are now verified there too. Rounds 02 onward are still unimplemented.

## Round 01: correctness and the defects that are visible to a reader — DONE

Everything in this round is measured, cheap, and user-facing. It is the whole of the P1 list except
the two that need a design decision.

Outcome per item: 1 done, 2 done, 3 done (six links, not three), 4 done, 5 done, 6 done,
**7 not done** (pushing is not authorised), 8 done, **9 done by a different route than the one
below**.

Three claims in this section turned out to be wrong, and the corrections are kept rather than
edited away:

- **Item 9, "`bun audit fix` — trivial", is false.** It reports `Fixed 0 of 20`:
  `@tailwindcss/typography@0.5.20` pins `postcss-selector-parser@6.0.10` exactly and the advisory
  needs `>=6.1.5`. The real fix was deleting the plugin, which had never been used. That also
  removed `@tailwindcss/forms` and halved the stylesheet.
- **Item 1c understated the cost.** Besides the 54.84 kB chunk, `remoteFunctions` was deploying a
  whole extra serverless function at `_app/remote.func` with its own routing rule. The function is
  gone; the unreferenced chunk is still emitted into `.svelte-kit/output/server`.
- **Item 1d's "needs Round 04" was wrong.** `handleError` does not need error tracking to be worth
  having: structured logging into the platform's runtime log is useful on its own, and it shipped
  this round. Sentry stays Round 04.

| #   | Change                                                                                                               | Why                                                                                                                      | Cost                |
| --- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| 1   | `export const prerender = true` on content routes, keep `/health` dynamic                                            | HTML is uncached on every request and renders in `iad1` for a Paris-edge visitor. Removes a function invocation per view | one line            |
| 2   | Add a `--font-mono` token; point `.reading code` and `.reading pre code` at it                                       | Code renders in Inter. Proven proportional: `iiii` 15.5px vs `MMMM` 57.8px. Worst defect on an engineering blog          | small               |
| 3   | Vertical padding on header and footer links to reach 24px                                                            | 3 standalone links are 19px tall. WCAG 2.2 AA 2.5.8 failure                                                              | small               |
| 4   | Derive canonical, `og:url`, sitemap and RSS from one configured production origin                                    | `url.origin` branded the `.vercel.app` host into a self-canonicalising duplicate of the whole site                       | small               |
| 5   | `x-robots-tag: noindex` for any non-production host                                                                  | Belt and braces for #4, independent of it                                                                                | trivial             |
| 6   | Security headers: `x-content-type-options`, `referrer-policy`, `permissions-policy`; add `includeSubDomains` to HSTS | Only HSTS is set, and it does not cover subdomains                                                                       | small               |
| 7   | Push `ab713d8` and `1b5cfc8`                                                                                         | Production runs a commit on no remote branch                                                                             | needs authorisation |
| 8   | Remove `drizzle.config.ts` from `tsconfig.json` `include`; delete `src/lib/vitest-examples/`                         | Stale references to deleted scaffold. TypeScript ignores missing globs silently                                          | trivial             |
| 9   | `bun audit fix`                                                                                                      | One moderate advisory, build-time devDependency                                                                          | trivial             |

### Added by Round 00.5, 2026-12-04

The source and build audits that Round 00 never ran found four more items. Three belong in Round 01
because they are one-line or one-dependency changes, and the first of them outranks everything
above it.

| #   | Change                                                                 | Why                                                                                                                                                                                             | Cost                  |
| --- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| 1a  | Delete the hidden locale link block at the end of `+layout.svelte`     | Every page is served at 4 self-canonicalising URLs with identical English content, 18 duplicates against 6 real pages, fed by internal links on every page. Worse than item 4 and cheaper       | one deletion          |
| 1b  | Install `@sveltejs/adapter-vercel` and name it in `vite.config.ts`     | `adapter-auto` leaves the production adapter unpinned and makes route-level `config` (regions, ISR) unexpressible, which is why a `cdg1` visitor is served from `iad1`. Prerequisite for item 1 | one dependency        |
| 1c  | Turn off `experimental.remoteFunctions` until a remote function exists | It emits a 54.84 kB `remote-entry.js` server chunk for zero remote functions                                                                                                                    | one line              |
| 1d  | Add a `handleError` hook once error tracking lands                     | No `handleError` exists, so a server-side exception is logged nowhere. This is the precise mechanism behind "production failure is silent"                                                      | small, needs Round 04 |

Two further items change priority on the evidence:

- **Paraglide removal moves out of housekeeping.** Its cookie locale strategy is what sets
  `Vary: Cookie` on every HTML response (`src/lib/paraglide/server.js:124`), so it is part of the
  root cause of item 1 and of P1 #5, while delivering zero translated content. Removing it, or
  dropping the cookie strategy, is a Round 01 change rather than a someday one.
- **Make the posts glob lazy** — **attempted in Round 01, reverted, and this description is wrong
  twice.** "Prerendering hides it for readers" is false: prerendering makes the document static and
  changes nothing about the client bundle it references. And the prescribed fix does not work:
  implemented exactly as written, all four bodies still shared one 14,752-byte chunk, statically
  imported by `app.js` and referenced in the prerendered `index.html`. Rollup's `moduleSideEffects`
  defaults to true, so the eager metadata glob keeps every compiled component. The real fix is a
  server-load boundary, where post metadata crosses as serialised data rather than as a component
  import. Measurement in `docs/verification/evidence/round-01/f19-lazy-glob-insufficient.txt`.
  **Round 02.**

## Round 02: deploy, then the ones that need a decision

**First: re-measure performance against production.** The deploy is done, but every figure in the
Round 00 baseline (LCP, CLS, TTFB, cold FCP, Lighthouse) predates it. Also reconcile the git state:
production runs a commit no remote has, and the project's git integration points at a `main` branch
that does not exist, so no push can deploy production.

**Second: F-19 properly**, as described above. Three modules, four route files, one new
serialisation boundary.

Then the two that need a decision, not just a patch:

| #   | Change     | The decision                                                                                                                                                                                                                                                                                      |
| --- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 10  | `og:image` | One static 1200x630 card, or per-post generated images carrying the headline. On a text-first publication the headline _is_ the hook, so per-post is the better answer and the headline is already in frontmatter. Either beats declaring `summary_large_image` with no image                     |
| 11  | Dark theme | The brief names one, `theme` is a registered URL parameter that currently does nothing, and `docs/decisions.md` claims presentation parameters change rendering. Today that claim is false. Either build it or correct the doc. **Show variants by sight before building**, per standing practice |

## Round 03: self-host the fonts

Separate because it unlocks the next item and has a privacy dimension of its own.

Inter 400 and 500, Newsreader roman and italic, into `static/fonts/` with `font-display: swap`.

- Removes 4 requests to Google and the render-blocking third-party stylesheet that produced the
  1780ms cold FCP.
- Stops leaking every visitor's IP to Google, which a site honouring Global Privacy Control should
  not be doing by default.
- Makes a tight CSP possible, which is why it precedes it.
- Makes font transfer size measurable, since `fonts.gstatic.com` sends no `Timing-Allow-Origin`.

## Round 04: observability, because right now failure is silent

In dependency order:

1. **Error tracking** (Sentry or equivalent). A runtime exception in production is currently
   invisible to everyone. CLAUDE.md requires this from day one and it is absent.
2. **Analytics with no PII.** There is zero field data, so real-user LCP, CLS and INP are unknown
   and INP cannot be measured at all. Every performance number in this baseline is lab data from
   one machine on one connection.
3. **Uptime monitoring** pointed at `/health`, which already exists and nothing polls.
4. **CSP**, once the fonts are local.

## Round 05: make the gates real

1. **CI.** There is no pipeline, so nothing stops a broken push. Type check, lint, build, and the
   story tests.
2. **Make Playwright runnable.** `chromium_headless_shell` is not installed, so the configured
   browser tests cannot run locally at all. Until that is fixed, "verified in a browser" depends on
   an external Chrome and the project's own test suite is decorative.
3. **Screen reader pass.** Never performed. The DOM being correct is not the same as a good
   announcement.
4. **Non-Chrome browsers.** Only Chrome 143 was tested, which matters for `oklch()` and `clamp()`.

## Round 06 and beyond: capability growth, in the order the content justifies

Each of these is optional today and becomes correct at a certain size. Listed with its trigger
rather than as a backlog to burn down.

| Capability                       | Build it when                                                                |
| -------------------------------- | ---------------------------------------------------------------------------- |
| Reading time                     | now, honestly. It is expected on a text site and costs nothing               |
| Table of contents                | posts routinely exceed ~1500 words. The mdsvex plugin is already configured  |
| Draft / publishing state machine | there is a post worth previewing before it is public                         |
| Search                           | more than ~20 posts                                                          |
| Newsletter                       | there is a reason to email, and a decision about Buttondown versus Resend    |
| Comments                         | the writing is attracting replies elsewhere that would be better placed here |
| Related posts                    | enough posts share a category for the suggestion to be non-random            |
| Series                           | a second multi-part piece exists                                             |

## Housekeeping, unscheduled

- **`adminblog.dawit.dev`** still resolves and is now an admin panel for a site with no public
  hostname, since `blog.dawit.dev` was removed. Needs a decision: remove it too, or keep it
  deliberately.
- **14 stale `vc-domain-verify` TXT records** on `_vercel.dawit.dev` for hostnames that mostly do
  not resolve. Each is a standing claim token for a name on this domain. Worth one pruning pass with
  per-record assertions.
- **Paraglide**: 4 locales, zero translated content. Translate or remove; shipping the machinery
  alone is the worst option.
- **Storybook**: `eslint-plugin-storybook` cannot be enabled under ESLint 10 without a
  `@ts-expect-error`. Revisit when upstream supports ESLint 10's `RuleDefinition`.

## Not planned, on purpose

Database, auth, sessions, a CMS and an image pipeline. See the declined section of
`capability-registry.md`. The absence of each is a decision with reasoning recorded, not a gap.
