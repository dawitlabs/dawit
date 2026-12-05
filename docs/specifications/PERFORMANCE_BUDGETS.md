# Performance budgets

Every number here was measured by running something. Where a target cannot be measured yet, it says so
rather than carrying an estimate.

## Field targets, and why none are reported

The directive sets LCP p75 <= 2.5s, INP p75 <= 200ms, CLS p75 <= 0.1 and cached TTFB <= 100ms. Those
are **75th-percentile field metrics from real users**. The site is not deployed and has no users, so
there is no field data, and there will be none until it is deployed with real-user monitoring.

Reporting a local number against a p75 field target would be the kind of claim this project is
specifically supposed to avoid. So the field column stays empty, and what follows is lab data, clearly
labelled as such.

## Lab measurements, 2026-12-05

Measured in Chromium against `astro preview` on localhost by `tests/e2e/performance.spec.ts`, which
is an assertion, not a report. Raw output: `docs/evidence/round-01/performance.json`.

Route measured: `/writing/vite-8-ships-rolldown/`, a 573-word article with code blocks and a table.

| Metric           | Measured                  | Budget           | Notes                                                      |
| ---------------- | ------------------------- | ---------------- | ---------------------------------------------------------- |
| LCP              | **244 ms**                | <1000 ms locally | No network latency. Measures render cost only              |
| FCP              | **244 ms**                | -                | Identical to LCP: the first paint _is_ the largest element |
| CLS              | **0**                     | <=0.1            | Meaningful locally: it depends on reflow, not bandwidth    |
| DOMContentLoaded | **71 ms**                 | -                |                                                            |
| Requests         | **8**                     | <=12             | Document, 1 CSS, 4 JS, 2 fonts                             |
| Total transfer   | **148,797 B** (145.3 KiB) | -                |                                                            |

LCP and FCP being equal is worth noting: the largest contentful element paints on the first paint, so
there is no second rendering pass where the article heading or body arrives late.

### Transfer breakdown, and the real finding

| Type      | Count | Transferred   | Decoded   | Share of page |
| --------- | ----- | ------------- | --------- | ------------- |
| **Fonts** | 2     | **120,564 B** | 119,964 B | **81.0%**     |
| Scripts   | 4     | 17,130 B      | 38,099 B  | 11.5%         |
| Document  | 1     | 6,812 B       | 25,081 B  | 4.6%          |
| CSS       | 1     | 4,291 B       | 18,329 B  | 2.9%          |

**Fonts are 81% of the article page.** Every other part of the budget is comfortable, and the two
Geist files outweigh the HTML, CSS and JavaScript combined by a factor of four.

That is the honest headline, and it reframes the optimisation work. Shaving JavaScript further would
move 11.5% of the payload; subsetting the fonts to the Latin range would move far more. The fonts are
cached across every page after the first request, so this is a first-visit cost rather than a
per-article cost, which is why it is not treated as a defect. It is recorded as the first thing to
measure in the performance round rather than guessed at now.

### JavaScript budget, the directive's hard limit

| Measurement                             | Value    | Budget    | Headroom     |
| --------------------------------------- | -------- | --------- | ------------ |
| `size-limit`, gzip, bundler view        | 15.46 kB | 100 kB    | 84.5% unused |
| Browser transfer, 4 files incl. headers | 17,130 B | 102,400 B | 83.3% unused |

Both are reported because they measure different things: `size-limit` compresses the bundle, the
browser also pays per-request header overhead. Neither is near the limit.

The 32,821-byte `client.DqrLj8w_.js` is the Svelte 5 client runtime, which is the price of having any
island at all. The theme toggle itself is 1,798 bytes. If the runtime ever became a problem the toggle
could be hand-written without Svelte, but at 12,935 bytes gzip against a 100 kB budget that would be
optimising the wrong thing.

### CSS

| Measurement        | Value    | Budget   |
| ------------------ | -------- | -------- |
| `size-limit`, gzip | 3.94 kB  | 30 kB    |
| Browser transfer   | 4,291 B  | 30,720 B |
| Decoded            | 18,329 B | -        |

Lightning CSS compresses 18.3 kB of authored CSS to 4.3 kB over the wire. `inlineStylesheets: "auto"`
inlines small stylesheets into the HTML, which is why the document's decoded size (25,081 B) is larger
than the article's text alone.

## Build and development, measured

| Measurement                           | Value                     | Method                                     |
| ------------------------------------- | ------------------------- | ------------------------------------------ |
| Production build, wall clock          | **7.794 s +/- 0.195 s**   | hyperfine, 3 runs, caches cleared each run |
| Production build, peak RSS            | **455.3 MiB +/- 3.3 MiB** | hyperfine                                  |
| Pages built                           | 5                         | astro build output                         |
| Dev server, cold to first page served | **10.5 s** median         | spawn to first HTTP 200, 3 runs            |
| Dev server, warm to first page served | **8.0 s** median          | same, caches retained                      |

### Vite 8 `bundledDev`, measured and not adopted

Vite 8's experimental full-bundle dev mode was benchmarked against the standard dev server on the same
machine, same number of runs:

| Mode         | Cold, to first page | Warm, to first page |
| ------------ | ------------------- | ------------------- |
| Standard     | **10.5 s**          | **8.0 s**           |
| `bundledDev` | 12.1 s              | 8.4 s               |

**`bundledDev` is slower here, not faster.** Honest caveats: three runs each, and the spread on this
2-core machine is wide, with one standard/warm run at 15.3 s against another at 7.8 s. The warm
difference (8.0 vs 8.4 s) is inside that noise and should not be treated as a result. Only the cold
gap looks directional, and even that needs more runs to assert.

So the conclusion is narrow and is the only one the data supports: **there is no evidence that
`bundledDev` improves startup on this hardware**, so it stays behind the `BLOG_BUNDLED_DEV=1` flag,
off by default. HMR latency has not been measured at all, and that is where the mode might still win.

## Budget enforcement

`pnpm size` fails the build when JavaScript exceeds 100 kB gzip or CSS exceeds 30 kB. The performance
spec fails when CLS exceeds 0.1, scripts exceed 100 kB transferred, the request count exceeds 12, or
local LCP exceeds 1 s. These run in `pnpm verify` and block on exit code.

## Not measured

Named so none of it is assumed: INP (needs real interaction with real users), TTFB (needs a deployed
origin and CDN), any field percentile, HMR latency, Lighthouse scores, and performance under
concurrent load. `@lhci/cli` and `k6` are in the technology matrix as `RESEARCHED` and are not
installed.
