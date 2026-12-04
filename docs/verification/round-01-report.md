# Round 01 verification report

Architectural foundations and production remediation. Branch
`engineering/round-01-foundations`, 2026-12-04. Baseline `1b5cfc8`, final `e091779`, 16 commits.

**Nothing was deployed.** Every claim below is about this machine's build output, this machine's
test runs, or a browser pointed at a local production preview. The public site still runs `ab713d8`.

## Status: CONDITIONAL PASS

Every P1 in the baseline is closed in the source. Ten findings are verified by executed evidence,
three are implemented and correct locally but cannot close without a deploy, two are partial with
the remaining part named, one was attempted and reverted with its measurement recorded, and one
dissolved. One new finding, and I introduced it.

It is conditional for one reason and it is the same reason Round 00 was: the symptoms of three P1
defects live in production, and production is unchanged. A `.vercel.app` host is still serving a
self-canonicalising duplicate of the whole site right now.

## What changed, in order

| Commit    | Finding            | Change                                                          |
| --------- | ------------------ | --------------------------------------------------------------- |
| `644f9f7` | F-22               | Round 00's baseline and evidence committed, lint gate green     |
| `0e6b9ee` | F-18, half of F-05 | Paraglide removed entirely                                      |
| `d61e910` | F-20               | `@sveltejs/adapter-vercel` pinned, `kit.paths.origin` set       |
| `ddf3ae2` | F-03               | Every public URL built from `site.origin`                       |
| `80e5a32` | F-05               | Every published route prerendered                               |
| `0becf20` | F-01               | `--font-mono` token, code no longer renders in Inter            |
| `a77807c` | F-04, F-02         | Six link targets to 24px; `twitter:card` to `summary`           |
| `d95779e` | F-06               | Four response headers plus `X-Robots-Tag` for previews          |
| `28f7cad` | F-24               | `remoteFunctions` off, one fewer deployed function              |
| `c06b936` | F-21               | `handleError` with structured, PII-free logging                 |
| `8fc0330` | F-26               | `escapeXml` moved to `seo.ts`, eight escaping tests             |
| `f634fec` | F-16, F-15, F-23   | Scaffold specs, the browser test project and a stale include    |
| `9cd454f` | F-13               | Two unused Tailwind plugins removed, stylesheet halved          |
| `cb7bd44` | F-06               | HSTS `includeSubDomains`, on Dawit's decision                   |
| `b14af2c` | —                  | Browser evidence: 7 screenshots and the measurement JSON        |
| `e091779` | —                  | This report, the ledger, the gates, and the baseline reconciled |

## Remediation summary

| Status             | Count | Findings                                                       |
| ------------------ | ----: | -------------------------------------------------------------- |
| **VERIFIED**       |    10 | F-01, F-04, F-13, F-15, F-16, F-18, F-20, F-21, F-22, F-26     |
| **IMPLEMENTED**    |     3 | F-03, F-05, F-06 — correct locally, symptom is in production   |
| **PARTIAL**        |     2 | F-02 (card fixed, no image), F-24 (function gone, chunk stays) |
| **DEFERRED**       |     1 | F-19, attempted and reverted, measurement recorded             |
| **NOT_APPLICABLE** |     1 | F-23, the project it described no longer exists                |
| **Untouched**      |    10 | F-07 to F-12, F-14, F-17, F-25, F-27                           |
| **New**            |     1 | F-28, introduced by the adapter in `d61e910`                   |

17 selected plus 10 untouched accounts for all 27 baseline findings.

### By severity

| Severity | In baseline | Closed in source | Still open                           |
| -------- | ----------: | ---------------: | ------------------------------------ |
| P0       |           0 |                0 | —                                    |
| P1       |           6 |                6 | F-02's image half remains            |
| P2       |           7 |                4 | F-07, F-08, F-09; F-19 deferred      |
| P3       |          14 |                6 | F-10 to F-12, F-14, F-17, F-25, F-27 |

"Closed in source" is not "fixed in production". Nothing was deployed.

## Architecture changes

**Rendering.** Six pages plus `robots.txt`, `sitemap.xml` and `rss.xml` are built once and written
as files. The deployed artefact goes from seven functions and zero static documents to three
functions and nine static files. The three remaining functions are `/health`, its `__data.json`,
and the catchall that renders `+error.svelte` for a path nobody published.

**URL architecture.** `site.origin` is the one trusted origin. It feeds `kit.paths.origin`, which
sets `url.origin` during prerendering and the trusted origin for CSRF checks, and it feeds every
canonical, `og:url`, sitemap entry, feed link and the `robots.txt` sitemap line. The article's
JSON-LD identity is built from the slug, which removed the layout's last client-side origin
dependency: a hydrating page can no longer rewrite its own canonical to the host serving it.

**Server and client boundaries.** `hooks.ts` and the Paraglide server middleware are gone;
`hooks.server.ts` now exports `handleError` only. No request-scoped mutable module state exists.
The one `{@html}` site and the feed's escaping are now owned by one module with eight tests.

**Internationalisation.** Removed. Four locale catalogues held one scaffold message each, no source
file called a message function, and the machinery cost two P1 defects: 18 duplicate indexable URLs
and the `Vary: Cookie` that would have fragmented the edge cache even after prerendering.

**Configuration.** The blog still declares no environment variables. The production origin is a
constant in `src/lib/site.ts` rather than an env var, which is what makes it available at build
time where prerendering needs it.

**Security.** Five response headers in `vercel.json`, verified present in the merged build output.
CSP deliberately absent, sequenced behind self-hosting the fonts.

**Observability.** One structured JSON line per unexpected server error, carrying route, method,
path, the platform request id, message and stack. Never the query string.

## Verification

Every command below was executed on this machine at the final commit unless noted.

| Command                                         | Exit | Result                                  |
| ----------------------------------------------- | ---: | --------------------------------------- |
| `bun x svelte-kit sync`                         |    0 |                                         |
| `bun x prettier --check .`                      |    0 | all matched files pass                  |
| `bun x eslint .`                                |    0 | 0 problems                              |
| `bun x svelte-check --tsconfig ./tsconfig.json` |    0 | 1036 files, 0 errors, 0 warnings        |
| `bun x vitest --run`                            |    0 | **25 passed**, 3 files                  |
| `bun run build`                                 |    0 | prerenders 9 documents                  |
| `vercel build --prod --yes`                     |    0 | writes `.vercel/output`                 |
| `bun x playwright test --browser=chromium -w 1` |    0 | 1 passed, 14.0s                         |
| `bun x playwright test --browser=firefox -w 1`  |    0 | 1 passed, 20.6s                         |
| `node verify.mjs` (Chromium 159 + Firefox 159)  |    0 | 20 page loads, 7 screenshots            |
| `bun audit`                                     |    0 | 19 remaining, all `tar`, all build-time |

Tests went from 15 (of which 3 were scaffold and 12 covered one file) to 25 across three files
covering three modules. 13 are new this round.

**Fail-before evidence.** The three mechanisms the new tests guard were broken deliberately in one
run: `jsonLd`'s `<` escape removed, `escapeXml`'s `&` replacement moved last, and `handleError`
changed to log `url.search`. Five tests failed, each the one that names that behaviour. Restored and
re-run green.

### Browser verification

Production preview on `localhost:4173`. Chromium 159.0.8154.6 at 375, 390, 430 and 1440; Firefox
159.0 at 1440. Home, article, about and a 404 path at each width.

- **F-01.** `.reading code` and `.reading pre code` both compute to the `--font-mono` stack with no
  Inter in it. Canvas glyph-advance probe: `iiii` 39.3 against `MMMM` 39.3 in Chromium, 39.6 against
  39.6 in Firefox. Round 00 measured 15.5 against 57.8.
- **F-04.** Zero anchors under 24px tall on home, article and the 404, at every width in both
  engines. One remains at 74x20: the RSS link inside a sentence on `/about`, which 2.5.8 exempts as
  an inline target.
- **F-18.** Zero locale links in the served HTML. `lang="en"`, no `dir` attribute.
- **F-02.** `twitter:card` reads `summary` on all four pages.
- A missing article returns a real **404**, not a soft 404, and the only non-2xx request on that
  page is its own document. Chromium logs that as a console error and Firefox does not; no asset
  fails anywhere on any page.
- No horizontal overflow at any width. Zero page errors anywhere.
- `navLandmarks` is 0 on every page, confirming F-10 is still open.

### No layout drift

Full-page height at 375, 390 and 430 is 1963, 1936 and 1850, **identical** to the Round 00
production captures once their deviceScaleFactor of 3 is divided out. The tap-target padding moved
nothing.

At 1440 Chromium 159 renders 1718 where Chrome 143 rendered 1750 and Firefox 159 renders 1750. The
hero block is pixel-identical across engines (`h1` 286.69 against 286.67, both 4 lines; lede 97.64
against 97.65, both 3 lines), so the 32px sits below it and matches one line of `--text-title` at
27px x 1.2. A post headline wraps differently between the two engines. Which one was not isolated.

## Before and after

Same machine, same build command, comparable conditions.

| Measurement                      |     Before |               After | Change                  |
| -------------------------------- | ---------: | ------------------: | ----------------------- |
| Main stylesheet, raw             |   35,087 B |            16,686 B | **-52.4%**              |
| Main stylesheet, gzip            |    6,918 B |             4,446 B | **-35.7%**              |
| Deployed serverless functions    |          8 |                   3 | -5                      |
| Static documents in the artefact |          0 |                   9 | +9                      |
| Indexable URLs per page          |          4 |                   1 | locale shadows gone     |
| Tests                            |         15 |                  25 | +10, 3 scaffold removed |
| Security response headers        |          1 |                   5 | +4                      |
| `bun audit` advisories           | 1 moderate | 18 high, 1 moderate | **worse, see F-28**     |

Not comparable and therefore not claimed: LCP, CLS, TTFB, cold FCP and `x-vercel-cache`. Round 00
measured those against production over a real network. A local preview on loopback is a different
measurement, and reporting it beside them would be a false comparison. They re-measure after a
deploy.

## Dependencies

| Package                          | Change  | Why                                                                    |
| -------------------------------- | ------- | ---------------------------------------------------------------------- |
| `@sveltejs/adapter-vercel@7.0.5` | added   | F-20. First-party; `adapter-auto` was already downloading it on Vercel |
| `@sveltejs/adapter-auto`         | removed | Replaced by the above                                                  |
| `@inlang/paraglide-js`           | removed | F-18. Zero translated content, two P1 defects                          |
| `@tailwindcss/typography`        | removed | F-13. No `prose` class anywhere in the source                          |
| `@tailwindcss/forms`             | removed | F-13. No form element anywhere in the source                           |
| `@vitest/browser-playwright`     | removed | F-16. Its only consumer was the deleted test project                   |
| `vitest-browser-svelte`          | removed | F-16. Same                                                             |

One added, six removed.

## Corrections to the Round 00 baseline

Recorded rather than edited away.

1. **"Prerendering hides [F-19] for readers" is false.** Prerendering makes the document static; it
   does not change the client bundle. The prerendered `index.html` still references the chunk
   holding every post body. F-19 is undiminished by this round's prerender work. Measured.
2. **Roadmap item 9, "`bun audit fix` — trivial", is false.** It reports `Fixed 0 of 20`, because
   `@tailwindcss/typography` pins the vulnerable version exactly. The fix was to delete the plugin,
   which turned out to be unused.
3. **F-19's own remediation note is insufficient.** "Make the glob lazy with `eager: false`,
   resolving the single component in `+page.ts`" was implemented exactly and changed nothing.
4. **F-24 understated the cost.** Besides the 54.84 kB chunk, `remoteFunctions` was deploying a
   whole extra serverless function at `_app/remote.func` with its own routing rule.
5. **Page options in `+layout.ts` do not cascade to `+server.ts` endpoints.** Not stated anywhere in
   the baseline, and it cost a build: `robots.txt`, `sitemap.xml` and `rss.xml` stayed functions
   across a full rebuild until each declared `prerender` itself. Recorded in `docs/gotchas.md`.

## Risks

| Risk                                     | Note                                                                                                                                             |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Production is unchanged**              | Every fix in this round is local. The duplicate `.vercel.app` property is still live and still indexable                                         |
| **18 high advisories, newly introduced** | All `tar`, all build-time, verified absent from the deployment, and unfixable upstream today. See F-28                                           |
| **HSTS `includeSubDomains` is sticky**   | Two years, browser-cached, not revocable on request. `adminblog.dawit.dev` was probed and is HTTPS-clean, but any _future_ subdomain must be too |
| **The noindex rule is untested**         | Well-formed in the merged config; that its `.vercel.app` host condition matches at request time has not been observed                            |
| **Headless component testing is absent** | Story play functions assert PostList's three states but only run in the Storybook UI                                                             |
| **Still no error tracking**              | `handleError` writes to the runtime log. Nothing alerts, and with everything prerendered it fires for little but unknown paths                   |
| **Still no CI**                          | Every gate in this round was run by hand. Nothing stops the next push from being red                                                             |
| **Still no field data**                  | Confidence that performance is good for real users remains 0.4, unchanged, because nothing was measured against production                       |
| **Contrast headroom is still 5%**        | Unchanged at 4.74:1 against 4.5                                                                                                                  |

## Blockers

- **Deployment.** Not authorised by this round, so F-03, F-05 and F-06 cannot be verified where
  their symptoms live.
- **Push.** Not authorised. F-08 is now worse: 18 commits sit unpushed across two branches.
- **DNS and Vercel project configuration.** Not authorised, so F-14 and F-17 stay open.
- **WebKit.** Still unrunnable on this Arch machine (F-27). Safari is unverified.
- **Search Console.** No access, so whether the 18 duplicate URLs were ever indexed is unknown.
- **Screen reader.** None available in this environment.

## Gates

| Gate | Area                    | Verdict              | Condition                                                                 |
| ---- | ----------------------- | -------------------- | ------------------------------------------------------------------------- |
| A    | Baseline traceability   | **PASS**             | All 27 findings accounted for in the ledger                               |
| B    | Critical defects        | **CONDITIONAL_PASS** | All six P1 closed in source; three cannot verify without a deploy         |
| C    | SvelteKit architecture  | **PASS**             | Routing, rendering, loading and boundaries verified from the build output |
| D    | Server/client isolation | **PASS**             | No private module reaches the client; no secret exists to leak            |
| E    | State correctness       | **PASS**             | No request-scoped module state; the one effect is unchanged               |
| F    | Content integrity       | **CONDITIONAL_PASS** | Public output verified; no frontmatter schema validation exists yet       |
| G    | URL correctness         | **CONDITIONAL_PASS** | Verified in the artefact, unverified on a live host                       |
| H    | Security                | **CONDITIONAL_PASS** | Headers verified in config, not on a response. F-28 open                  |
| I    | Cache and reliability   | **CONDITIONAL_PASS** | Artefact is static; edge behaviour unobserved                             |
| J    | Testing                 | **PASS**             | 25 tests, 2 e2e runs, all green, with fail-before evidence                |
| K    | Build                   | **PASS**             | Both `bun run build` and `vercel build --prod` exit 0                     |
| L    | Performance             | **CONDITIONAL_PASS** | CSS halved and measured; vitals not comparable without a deploy           |
| M    | Architecture governance | **PASS**             | Registry, roadmap, ADRs and gotchas updated to the implementation         |
| N    | Operational readiness   | **CONDITIONAL_PASS** | Deployment procedure documented; rollback is `git revert`, untested       |
| O    | Evidence integrity      | **PASS**             | Every claim traces to a recorded command or artefact                      |

8 PASS, 7 CONDITIONAL_PASS, 0 FAIL, 0 BLOCKED.

## Deployment

**No deployment was performed, and none is authorised.** `vercel build` was run locally to inspect
the merged routing config; it writes to `.vercel/output` and contacts Vercel only to read project
settings.

When a deploy is authorised, the smoke checks that close the three IMPLEMENTED findings are:

```
curl -sI https://dawit.dev/            # x-vercel-cache, and no vary: Cookie
curl -sI https://dawit.dev/ | grep -i strict-transport   # one header, with includeSubDomains
curl -s  https://dawit.dev/sitemap.xml | grep -c dawit.dev
curl -sI https://<preview>.vercel.app/ | grep -i x-robots-tag
curl -s -o /dev/null -w '%{http_code}' https://dawit.dev/es/about   # expect 404
```

Rollback is `git revert` of the relevant commit and a redeploy; no migration, no data, no state.

## Git state

- Branch: `engineering/round-01-foundations`, 15 commits ahead of `blog`
- `blog`: `644f9f7`, 3 commits ahead of `origin/blog`
- Working tree: clean
- **18 commits unpushed in total. Nothing was pushed, merged or deployed.**

## Round 02 handover

In the order the evidence supports.

1. **Deploy and re-verify.** Three P1 findings are waiting on it, and every performance figure in
   the baseline needs re-measuring against the new artefact.
2. **F-19 properly.** Post metadata becomes server load data rather than a component import, with
   `posts.ts` split so the eager glob stays server-side. Three modules, four route files, one new
   serialisation boundary. The measurement and the reason the cheap fix fails are already written up.
3. **`og:image`** (F-02's remaining half) and **the dark theme** (F-07). Both need variants shown by
   sight first.
4. **F-10 and F-11**, a `nav` landmark and a skip link. The cheapest open accessibility items;
   `navLandmarks` is measured at 0.
5. **Frontmatter validation.** Gate F is conditional because nothing rejects a post with a missing
   `summary` or a malformed date. Four posts make it cheap now and expensive later.
6. **CI** (Round 05 in the roadmap, but every gate in this round was run by hand).

## Final verdict

**CONDITIONAL PASS.** Release readiness: **READY_FOR_DEPLOYMENT_REVIEW**.

The conditions: the three IMPLEMENTED findings close only on a deploy, F-28 is accepted rather than
fixed, and F-19 is deferred with its measurement recorded rather than quietly dropped.
