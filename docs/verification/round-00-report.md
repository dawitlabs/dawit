# Round 00 verification report

Production baseline for `https://dawit.dev`. 2026-12-04.

> **Superseded in part by Round 00.5**, same day. That round ran the build gate this one skipped and
> audited the SvelteKit source architecture and the bundle. It found one more P1 and raised the
> finding count from 17 to 26. The gate verdict moved to audit **PASS** with production readiness
> **READY_WITH_KNOWN_LIMITATIONS**. See `round-00-gates.md`, and the continuation at the end of this
> file. Two claims below are corrected there.

## Status: CONDITIONAL PASS

The site is live, correct and complete. Every route serves, the content is intact, no console error
occurs, no secret is exposed, no injection vector exists, contrast passes AA, and Core Web Vitals
pass comfortably in lab conditions. **There is no P0 defect.**

It is conditional, not a pass, for two reasons. Five P1 defects are open, each measured and each
cheap to fix. And several properties the directive asks about could not be verified at all, listed
at the end; a baseline that hides its blind spots is not a baseline.

## What was actually done

### Commands and probes

- `git status -sb`, `git log`, `git diff --name-only origin/blog..HEAD`, `git ls-tree`,
  `git branch -r --contains`, `git diff e277f73..ab713d8`
- `vercel inspect`, `vercel project ls`, `vercel teams ls`, `vercel api /v9/projects/blog/domains`,
  `vercel domains ls`
- `curl` against every route, plus `/health`, `/robots.txt`, `/sitemap.xml`, `/rss.xml`, a 404 path,
  `/demo`, `/demo/better-auth`
- Header capture to `docs/audit/evidence/headers-apex.txt`
- Host-header injection test: `X-Forwarded-Host: evil.example` and `Host: evil.example`
- DNS over HTTPS through Cloudflare, Google, AdGuard and DNS.SB
- `openssl s_client` certificate inspection for both hosts
- Exposure probes: `/.env`, `/.env.local`, `/.git/config`, `/package.json`, `/bun.lock`,
  `/.vercel/project.json`, and the production bundle's `.map`
- `bun audit`
- Cloudflare DNS API: zone listing, record read-back, two asserted deletes

### Browser work, Chrome 143 over the DevTools protocol

- Console and network capture on home and article
- `PerformanceObserver` for LCP, CLS and long tasks, installed before load
- Resource Timing for per-type transfer and decoded sizes
- Nine viewport widths, light and dark preference
- Computed-style and bounding-box measurement for type scale, reading measure, tap targets
- `document.fonts.check` for all four faces
- Glyph-advance probe to test whether the code font is monospaced
- Canvas-composited WCAG contrast computation for every distinct text role
- Tab traversal and `:focus-visible` inspection
- Lighthouse mobile navigation audit

### Tests

**No test suite was run, and that is itself a finding.** Playwright is configured but
`chromium_headless_shell` is not installed, so the project's browser tests cannot run locally at
all. Vitest exists but contains only `sv` scaffold example specs. Nothing was fabricated in their
place: all verification above is direct measurement against production.

### Measurements

|            | Desktop warm | Mobile, Slow 4G + 4x CPU | Cold, first load |
| ---------- | ------------ | ------------------------ | ---------------- |
| LCP        | 436ms        | 760ms                    |                  |
| CLS        | 0            | 0                        |                  |
| FCP        | 436ms        | 760ms                    | **1780ms**       |
| TTFB       | 112ms        | 563ms                    |                  |
| Long tasks | 0            | 2 (162ms)                |                  |

Weight: 24 requests, ~72.7 KB transferred. JS 60,013 B over 17 files, CSS 9,064 B over 3,
document 3,603 B. Zero images.

Contrast: 13 distinct text roles, all pass AA. Faint role `#707070` on `#fafafa` = **4.74:1**.

Lighthouse mobile: accessibility 100, best practices 100, SEO 100, agentic browsing 100, 46 passed,
0 failed.

### Screenshots

Eleven files in `docs/audit/evidence/`: nine widths (320, 375, 390, 430, 768, 1024, 1280, 1440,
1920), one article page, one dark-preference capture. Plus the Lighthouse HTML and JSON reports and
the captured headers.

## Defects

### P0

None.

### P1

| #   | Defect                                                                                                                                          | Evidence                                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Code blocks render in **Inter, a proportional font**                                                                                            | Glyph probe: `iiii` 15.5px vs `MMMM` 57.8px, `isMonospaced: false`. `.reading pre code` inherits `var(--font-ui)`; no `--font-mono` token exists          |
| 2   | `twitter:card: summary_large_image` with **no `og:image` on any page**                                                                          | 6 of 6 pages. Every share renders a broken large card                                                                                                     |
| 3   | `blog-eosin-beta-87.vercel.app` serves the **whole site at 200, self-canonicalising**, with its own `Allow: /` robots and sitemap, no `noindex` | A full duplicate property competing with `dawit.dev`                                                                                                      |
| 4   | **3 standalone links fail WCAG 2.2 AA 2.5.8** at 19px height                                                                                    | `Dawit Worku` 90x19, `About` 35x19, `RSS` 24x19, plus `Follow by RSS` 83x15. Lighthouse does not test this criterion                                      |
| 5   | **HTML is never cached at the edge**                                                                                                            | `x-vercel-cache: MISS` on 3 consecutive requests, `max-age=0, must-revalidate`, `vary: Cookie`. Every view runs a function in `iad1` for a `cdg1` visitor |

### P2

| #   | Defect                                                                                                                                                                                                                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6   | Only HSTS is set. No CSP, `x-content-type-options`, `referrer-policy`, `permissions-policy` or frame protection. HSTS lacks `includeSubDomains` and `preload`                                                                                   |
| 7   | No dark theme. Zero `prefers-color-scheme` rules, while the brief names one, `theme` is a registered URL parameter, and `docs/decisions.md` claims presentation parameters change rendering. **Docs and code disagree; the code is what ships** |
| 8   | Production runs `ab713d8`, which is on no remote branch. Build inputs are byte-identical to `e277f73`, so it is a traceability defect, not a correctness one                                                                                    |
| 9   | Fonts are third party: 4 requests to Google, one render-blocking stylesheet, visitor IP leaked to Google on a site that honours GPC. Cause of the 1780ms cold FCP                                                                               |

### P3

| #   | Defect                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------- |
| 10  | No `<nav>` landmark anywhere (`querySelectorAll('nav').length === 0`)                                                           |
| 11  | No skip link (WCAG 2.4.1, Level A; mitigated by there being one link before main)                                               |
| 12  | No `prefers-reduced-motion` rules. Latent: nothing animates yet                                                                 |
| 13  | `postcss-selector-parser` moderate advisory, devDependency only, build-time, not in the bundle                                  |
| 14  | `http://www.dawit.dev` takes 2 redirect hops to reach the apex                                                                  |
| 15  | `tsconfig.json` `include` still lists `drizzle.config.ts`, deleted in `e277f73`. Silent, since TypeScript ignores missing globs |
| 16  | `src/lib/vitest-examples/` scaffold specs still ship                                                                            |
| 17  | 14 stale `vc-domain-verify` TXT records for hostnames that mostly do not resolve                                                |

## Questions the directive asked, answered

**Does `/demo/better-auth` indicate a missing implementation?** No. `git log` shows it deleted in
`e277f73`, and `git ls-tree ab713d8 | grep -c routes/demo` returns **0**, so production never served
it. It was `sv` scaffold importing a Drizzle client that throws on an unset `DATABASE_URL`, so it
500'd in every environment it existed in. The 404 is correct. No implementation was invented.

**Does deriving canonical URLs from `url.origin` create a security or SEO risk?** Security: tested,
and **no**. Under `X-Forwarded-Host: evil.example` the canonical, `og:url`, sitemap and RSS all
stayed `https://dawit.dev`, and an unknown `Host` returns 404. Vercel resolves the host before
SvelteKit builds `url`. But it is safe _because of the platform_, not the code: the same code behind
a permissive proxy would emit attacker-controlled canonicals. SEO: **yes**, and it already happened.
P1 #3 is exactly this pattern branding the `.vercel.app` host. An explicitly configured trusted
production origin fixes both, and is recommended.

**What is the `dawit.dev` / `blog.dawit.dev` relationship?** It was a live conflict, not a
hypothetical. `blog.dawit.dev` resolved via a _different_ project target and served a complete
separate blog: 9 essays, a Keystatic admin, giscus comments, a Buttondown newsletter, its own valid
certificate and Search Console verification, owned by a Vercel project **in neither of Dawit's
scopes**. An earlier draft of the SEO audit claimed the hostname did not exist, asserted from
Vercel's domain list without checking DNS; that claim was wrong and has been corrected in place.

**Was the 402 on `www` caused by DNS?** **Unproven, and the earlier attribution is withdrawn.** No
`x-vercel-id`, resolver trace or serving IP was captured at the time. A Vercel 402 normally
indicates a billing state, which fits this domain's history, but that is a story, not a
measurement. Cause recorded as unknown.

**Did the metadata contrast change work?** Yes, verified computationally on the live page. Alpha
0.6 composites to `#707070` on `#fafafa` = 4.74:1, against the 4.5 requirement, up from 2.97:1. One
caveat: 5% of headroom, and the minimum passing alpha is 0.59. A first attempt at this measurement
was wrong (Chrome returns computed `color` in `oklch()`, so a regex read `0.19 0 0` as RGB and
returned 1:1 for everything); redone through canvas compositing.

## Changes made during this round

Round 00 is verification, so the repository was not modified except to add the audit documents and
evidence. One exception, on explicit instruction:

**`blog.dawit.dev` was removed.** Dawit ordered it, and reaffirmed when the destructive and
outward-facing nature was raised. Because the serving project is outside both of his Vercel scopes,
he could not detach the hostname there, so DNS was the only lever and the complete remedy. Using
the personal scoped Cloudflare token, each delete preceded by an exact-content assertion:

```
CNAME  blog.dawit.dev  -> 8554494220d0017b.vercel-dns-017.com      deleted
TXT    _vercel.dawit.dev  "vc-domain-verify=blog.dawit.dev,..."    deleted
```

Zone 47 records to 45. Verified after: NXDOMAIN from Cloudflare and Google; apex, `www`, article
routes and `/rss.xml` unaffected; MX, SPF, DMARC, both DKIM keys, Google verification and
`adminblog.dawit.dev` untouched. Global convergence is **not** claimed: this machine's resolver
still answers from cache, and so will any resolver that cached the record, until the TTL expires.

Two commits remain unpushed and were not pushed, per the directive.

## Risks

| Risk                                   | Note                                                                                                                                                            |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Production failure is silent**       | No error tracking. A runtime exception reaches users and nobody is told                                                                                         |
| **No field data exists**               | Every performance figure here is lab data from one machine in Addis Ababa. Real-user LCP, CLS and INP are unknown, and INP is unmeasurable without RUM          |
| **Nothing gates a push**               | No CI. Type errors, lint failures and broken builds reach production unimpeded                                                                                  |
| **The project's own tests cannot run** | Playwright's browser is not installed; Vitest holds only scaffold specs. "Verified in a browser" currently depends on an external Chrome                        |
| **Contrast headroom is 5%**            | 4.74 against 4.5. Any lightening of ink or darkening of paper breaks AA                                                                                         |
| **The duplicate origin is still live** | P1 #3 is unfixed. The `.vercel.app` host continues to serve an indexable copy                                                                                   |
| **Credential ambiguity**               | A work Global API Key reaching every zone sits beside the personal scoped token with nothing in either filename to distinguish them. Nearly used on this domain |
| `adminblog.dawit.dev`                  | Now an admin panel for a front end with no public hostname                                                                                                      |

## Not verified

Stated plainly rather than implied by omission.

- **No screen reader was run.** Structure was read from the DOM. NVDA, JAWS and VoiceOver behaviour
  is unknown.
- **Only Chrome 143.** Safari and Firefox untested, which matters for `oklch()` and `clamp()`.
- **INP**: not measured, and not estimated.
- **Field metrics**: none exist.
- **True cold-cache mobile LCP**: in two of three runs the Google fonts came from browser cache
  (`transferSize: 0`), so the throttled figures exclude a cold font fetch. The real value sits
  between 760ms and the 1780ms cold FCP and was not isolated.
- **Font transfer sizes**: unavailable, because `fonts.gstatic.com` sends no `Timing-Allow-Origin`.
  Not estimated.
- **Search Console / Bing data**: no access. Indexing status, impressions, crawl behaviour and any
  prior manual action on this domain are unknown. Nothing here predicts rankings.
- **Structured data** was validated by parsing, not through Google's Rich Results Test.
- **Zoom to 400%**: not tested directly; the 320px reflow pass is the usual proxy.
- **`forced-colors` / High Contrast**: untested.
- **No load, penetration or fuzz testing**: out of scope by instruction.
- **Which Vercel project served `blog.dawit.dev`**: not identified. It is in neither of Dawit's two
  scopes, and enumerating 100+ projects to find it was not justified once DNS removal had settled it.

## Deliverables

| File                                          | Contents                                                                         |
| --------------------------------------------- | -------------------------------------------------------------------------------- |
| `docs/audit/production-baseline.md`           | Deployment identity, routes, the demo-route answer, caching                      |
| `docs/audit/browser-verification.md`          | Console, network, fonts, navigation, keyboard                                    |
| `docs/audit/visual-audit.md`                  | Nine widths, type scale, reading measure, the code font defect, dark mode        |
| `docs/audit/performance-baseline.md`          | Vitals cold and warm, desktop and throttled, weight, lab vs field                |
| `docs/audit/accessibility-audit.md`           | Contrast arithmetic, target size, structure, Lighthouse's blind spot             |
| `docs/audit/security-baseline.md`             | Headers, injection, host-header test, exposure probes, dependencies, credentials |
| `docs/audit/seo-audit.md`                     | Metadata, `og:image`, the duplicate origin, the subdomain correction             |
| `docs/audit/domain-verification.md`           | DNS across resolvers, TLS, redirects, the 402 withdrawal, the removal            |
| `docs/architecture/capability-registry.md`    | Every capability with status and evidence, including declined ones               |
| `docs/architecture/implementation-roadmap.md` | Rounds 01 onward, ordered by value per unit of effort                            |
| `docs/verification/round-00-report.md`        | This document                                                                    |
| `docs/audit/evidence/`                        | 11 screenshots, Lighthouse HTML and JSON, captured headers                       |

## Gate

**CONDITIONAL PASS.** The baseline is established and trustworthy. Round 01 may proceed, and should
begin with items 1 to 9 of the roadmap: all measured, all cheap, none requiring a design decision.

The conditions on this pass: items 1 to 5 of the P1 list close before any new capability is built,
and error tracking plus CI land before the publication is treated as production infrastructure
rather than a site that happens to be online.

---

# Round 00.5 continuation

2026-12-04, same day. This round existed because the Round 00 gate above was honest about three
holes: no build command had been run, the SvelteKit source architecture had never been audited, and
the bundle had never been analysed. Those are Gate D, Part II and Part III of the directive.

## What was done

- **Gate D executed in full.** Eleven commands with exit codes and durations, in
  `docs/audit/build-verification.md`. Eight green, two tooling failures, one browser install.
- **Part II audited from source**, in `docs/audit/sveltekit-architecture.md`: route registry,
  rendering strategy, the single load function, execution boundaries, reactivity, hydration
  determinism, hooks, error handling, endpoint semantics.
- **Part III measured from the built output**, in `docs/audit/bundle-analysis.md`: chunk sizes,
  dependency graph, tree-shaking effectiveness, adapter output.
- **Machine-readable baseline produced**: `baseline.json`, `findings.json`, `route-registry.json`,
  `verification-gates.json`. Four rather than the seven the directive lists, because
  `capability-registry.md` and `performance-baseline.md` already exist as prose and the evidence
  index folded into `baseline.json`. No empty file was created to hit a count.
- **Gates and scorecard**, in `round-00-gates.md`.

## New findings

| ID   | Severity | Finding                                                                                                                                                                                                                                                                                                                                            |
| ---- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-18 | **P1**   | Every page is served at four self-canonicalising URLs. `/es/about`, `/am/about` and `/ar/about` all return 200 with the identical English page, each declaring itself canonical, each linked from a hidden `<div>` on every page, all crawlable, none in the sitemap, zero `hreflang`, `lang="en"` on all four. 18 duplicates against 6 real pages |
| F-19 | P2       | The home page and every article ship the compiled body of every post. `chunks/CWbPB7IR.js`, 14,135 bytes raw, contains all four, and both content nodes import it. Roughly 3.5 kB raw per post, linear                                                                                                                                             |
| F-20 | P2       | The production platform is undeclared. `adapter-auto` with no `@sveltejs/adapter-vercel` dependency and no `vercel.json`, so the adapter is unpinned, route-level `config` is unexpressible, and a local build produces no deployable artefact                                                                                                     |
| F-21 | P2       | No `handleError` hook, so a server-side exception is recorded nowhere. This is the precise mechanism behind the "production failure is silent" risk listed above                                                                                                                                                                                   |
| F-22 | P3       | `bun run lint` is red on the committed tree. Two files, both Lighthouse reports; the uncommitted `.prettierignore` line is the fix and must land in the same commit as the evidence                                                                                                                                                                |
| F-23 | P3       | `vitest --project client` fails on a clean machine and no project script installs a browser for it                                                                                                                                                                                                                                                 |
| F-24 | P3       | A 54.84 kB `remote-entry.js` is emitted for zero remote functions. All three enabled experimental flags are unused                                                                                                                                                                                                                                 |
| F-25 | P3       | `POST /health` returns 403 rather than 405. Mechanism not confirmed                                                                                                                                                                                                                                                                                |
| F-26 | P3       | `jsonLd()` is the project's only XSS boundary and has no test. `escapeXml()` in the feed has none either                                                                                                                                                                                                                                           |

Severity counts moved from 0 / 5 / 4 / 8 to **0 P0, 6 P1, 7 P2, 13 P3**.

## Root causes found for findings already recorded

Three defects above were observations; this round found their mechanisms.

- **P1 #5, HTML never cached**, has two causes and both are confirmed. No route exports `prerender`
  anywhere in the project, so every view runs a function; and Paraglide's cookie locale strategy
  sets `Vary: Cookie` at `src/lib/paraglide/server.js:124`, which would fragment a shared cache even
  with a usable `max-age`. The i18n layer costs cacheability and delivers zero translated content.
- **P1 #1, the code font**, is `src/routes/layout.css` declaring
  `.reading code { font-family: var(--font-ui) }` with no `--font-mono` token in the `@theme` block.
  It affects 19 sites across 3 of the 4 posts: 17 inline spans and 2 fenced blocks.
- **P2 #7, no dark theme**, confirmed at source: zero `prefers-color-scheme` rules exist, and
  `layout.css` is the only stylesheet.

## Two corrections to the report above

Recorded here rather than edited away, because both wrong answers were plausible.

1. **"The project's browser tests cannot run locally at all" is withdrawn.** `test:e2e` is
   `playwright install && playwright test`, so the end-to-end suite installs its own browser. It
   could always have run; it had never been run. Only the Vitest `client` project genuinely fails on
   a clean machine, because it has no install step.
2. **Cross-browser coverage improved but is not closed.** The e2e test passes on **chromium and
   firefox**, and a computed-style probe shows the two engines resolving `oklch()` and `clamp()`
   identically, with the faint metadata role compositing to `rgb(112, 112, 112)` on both. That is
   the same `#707070` measured in Chrome 143, so the 4.74:1 contrast result holds cross-engine, and
   the code font defect is confirmed as a stylesheet fact rather than a Chrome quirk.

   **WebKit remains unverified.** It was authorised, and `webkit-2388` downloaded and installed
   cleanly, but Playwright's WebKit is built for Ubuntu 24.04 and this machine is Arch. It needs
   `libicu*.so.74` where Arch has ICU 78, and `libxml2.so.2` where Arch has `libxml2.so.16`.
   Extracting Ubuntu's `libicu74` into the browser bundle cleared the first without touching the
   system; the second would need a `sudo` install, which is a change to the machine rather than the
   project and was not made. See `build-verification.md` for the full trace, including two wrong
   readings corrected along the way.

A third correction belongs to this round itself. The first two attempts to test whether the
committed tree passes Prettier were both wrong, in opposite directions, and
`build-verification.md` records how. The short version: one run checked zero files and reported
success, the next overrode the ignore path globally and reported 122 files by sweeping in generated
Paraglide code. Only a scoped run answered the question.

## What this round did not do

- **Nothing was changed in the product.** The only writes were documentation, and
  `bun x playwright install chromium`, which writes to `~/.cache/ms-playwright` and not to the
  repository. The two unpushed commits are still unpushed.
- **No WebKit verification**, as above.
- **No local failure simulation.** Gate L is conditional for this reason.
- **No field data**, which remains the weakest point in the whole baseline. Confidence that
  performance is good for real users is 0.4.
