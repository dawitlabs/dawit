# APEX performance measurements

Every number here was measured on 2026-12-07 on this machine (i5-6300U, 2 cores, under load from
the build itself). **All of it is lab data.** Nothing here is field data: the redesign has not been
deployed, so there is no CrUX or real-user number for it yet. Field performance should be read
from Vercel Speed Insights or CrUX after release.

## Bytes (size-limit, gzipped, from the production build)

| Budget                                               | Before APEX                                             | After        | Limit          |
| ---------------------------------------------------- | ------------------------------------------------------- | ------------ | -------------- |
| Public JS, every chunk the build emits               | 98.68 kB                                                | **49.51 kB** | 100 kB         |
| Article CSS (shared + article-only)                  | 9.07 kB (shared only, the article chunk was unmeasured) | 14.44 kB     | 30 kB          |
| Front page document incl. inlined styles and scripts | not budgeted                                            | 8.15 kB      | 11 kB          |
| Article document incl. inlined scripts               | 10.3 kB                                                 | 11.15 kB     | 12 kB (was 11) |

Public JS halved because GSAP, ScrollTrigger and Lenis no longer load on public pages
([ADR 0010](../../adr/0010-no-motion-library-on-public-pages.md)). The article document grew by
the cover object, about 0.4 kB gzipped ([ADR 0011](../../adr/0011-cover-objects-are-content.md)),
which is why its budget moved to 12 kB.

## Lighthouse, local A/B (medians of three)

Lighthouse 12.6.0 (cached by npx; the current release is 13.x). Both versions built the same way
(`PREVIEW_ADAPTER=node`) and served by `astro preview` side by side: before = `a0bfe39` in a git
worktree, after = `feat/apex` at the second refinement pass. Three rounds, alternating before and
after within each round so load drift hits both. Raw scores per run are in
`evidence/lighthouse/ab-local/summary.json`.

| Page    | Mobile perf | Mobile LCP     | Mobile TBT | Desktop perf |
| ------- | ----------- | -------------- | ---------- | ------------ |
| Home    | 88 → **96** | 3362 → 2385 ms | 71 → 41 ms | 100 → 100    |
| Writing | 91 → **97** | 3065 → 2269 ms | 29 → 51 ms | 100 → 100    |
| Article | 94 → **94** | 2796 → 2720 ms | 2 → 107 ms | 100 → 100    |
| About   | 92 → **97** | 3055 → 2419 ms | 26 → 34 ms | 100 → 100    |

Accessibility and best practices scored 100 on every one of the 48 runs. SEO reads 66 for both
versions locally because a local build has no `PUBLIC_SITE_URL` and therefore serves `noindex`
by design; production scored SEO 100 on all four pages before APEX, and the redesign does not
change the metadata, canonical URLs, sitemap or robots rules that score depends on.

Read with care:

- Local mobile LCP is pessimistic. The preview server does not compress, and Lighthouse simulates
  slow 4G over uncompressed assets. Production compresses (Brotli on Vercel).
- **The article stays at 94 on mobile**, one point under the brief's 95. Its median blocking time
  rose from 2 ms to 107 ms. The cause is not established. The likeliest candidate is the cover's
  26 three-dimensional layers and their entrance animation, which are expensive in a
  software-rendered headless browser (the same cost made the browser suite's press tests flaky
  until they polled); that has not been profiled.
- Two runs in round 2 were outliers under a load spike (home desktop 54, About mobile 77); the
  medians exclude them by construction.

Production before APEX, for context (single runs, 2026-12-07): mobile 85 / 93 / 99 / 77 and desktop
100 / 100 / 98 / 100 for home, writing, article and about, all with accessibility, best practices
and SEO at 100.

## Core Web Vitals, lab (`measure.mjs`, final capture)

See `ACCESSIBILITY.md` for the full per-page table. Lab LCP on the local preview stayed under
1.3 s on every page and theme at desktop size, and CLS stayed at or under 0.003. INP cannot be
measured in a lab run without real interaction; it is a field metric.

## What was not measured

- Field data of any kind.
- A Chrome DevTools performance trace with CPU throttling (the DevTools MCP was not used).
- The cost of the cover tilt script under sustained pointer movement (it is rAF-throttled and
  loads on the front page only).

## Production, after the follow-up fix (PageSpeed Insights, 2026-12-07 23:11 +03)

After `295925a` (the cover's entrance animation removed, account islands hydrated by width) the
live article measured **100 / 100 / 100 / 100** on mobile on Google's hardware: Lighthouse 13.6.0,
emulated Moto G Power on slow 4G, LCP 1.1 s, TBT 0 ms, CLS 0, Speed Index 1.9 s. Run by Dawit in
the browser; the local runs at the same time were invalid (another session's Swift build held the
load average above 10). No field data yet: CrUX has too few visits. Open diagnostics, not scored:
render-blocking requests (estimated 420 ms) and one non-composited animated element.
