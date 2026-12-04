# Performance baseline

Round 00, 2026-12-04. Production, Chrome 143 via the DevTools protocol.

## Lab and field are not the same thing, and only lab exists here

Everything below is **lab data**: synthetic loads from one machine in Addis Ababa over one
connection. There is **no field data at all**, because no analytics or RUM is installed. So:

- No real-user LCP, CLS or INP distribution exists, and none is estimated here.
- **INP is unmeasured.** It needs real interactions from real users. The site has exactly one
  interactive control, the code copy button, so INP is likely excellent, but that is a prediction,
  not a measurement, and it is not reported as a number.
- A single run from one location is not a performance verdict for all users.

## Core Web Vitals, measured with PerformanceObserver

Observers were installed before load via an init script, not read from a buffer after the fact.

| Metric         | Desktop, warm | Mobile, Slow 4G + 4x CPU | Target   |
| -------------- | ------------- | ------------------------ | -------- |
| LCP            | **436ms**     | **760ms**                | < 2500ms |
| CLS            | **0**         | **0**                    | < 0.1    |
| FCP            | 436ms         | 760ms                    | < 1800ms |
| TTFB (browser) | 112ms         | 563ms                    | < 800ms  |
| Load event     | 342ms         | 689ms                    |          |
| Long tasks     | 0             | 2, 162ms total           |          |
| TBT            | ~0ms          | ~162ms                   | < 200ms  |
| INP            | not measured  | not measured             |          |

LCP element is `H1.text-display` in both cases, which is correct for a text-first page: the largest
paint is the headline, and it arrives with the HTML.

**CLS is 0 with an empty shift list on every single run.** Not "approximately zero": no layout
shift was recorded at all. `display=swap` fonts usually cost something here and do not, because the
fallback metrics are close enough.

### The one genuinely cold measurement

The first load of the session, before anything was cached:

```
FCP / first-paint   1780ms
DOMContentLoaded    1730ms
load                2575ms
```

That is the honest cold number and it is 4x the warm one. The gap is third-party font setup: DNS,
TLS and two round trips to `fonts.googleapis.com` and then `fonts.gstatic.com` before any text can
paint.

**Stated as a limitation:** in the two later runs the Google font files were served from the browser
cache (`transferSize: 0`, `duration: 0`), so those LCP figures do not include a cold font fetch. The
true cold-cache mobile LCP lies somewhere between 760ms and the 1780ms cold FCP, and it was not
isolated. Measuring it properly needs a cleared host cache per run.

## Weight and request count

Measured from the Resource Timing API, home page.

| Type       | Count  | Transferred  | Decoded   |
| ---------- | ------ | ------------ | --------- |
| Document   | 1      | 3,603 B      | 9,261 B   |
| JavaScript | 17     | 60,013 B     | 134,704 B |
| CSS        | 3      | 9,064 B      | 42,167 B  |
| Fonts      | 3      | not reported |           |
| **Total**  | **24** | **~72.7 KB** |           |

Font transfer size is unavailable because `fonts.gstatic.com` sends no `Timing-Allow-Origin` header,
so the browser zeroes it for cross-origin resources. Not fabricated here. Self-hosting would make it
measurable as a side effect.

72.7 KB over 24 requests is genuinely light. JS heap after load: 2.8 MB.

## P1: nothing is cached at the edge

Three consecutive requests to the same article:

```
x-vercel-cache: MISS   age: 0   cache-control: public, max-age=0, must-revalidate
x-vercel-cache: MISS   age: 0   cache-control: public, max-age=0, must-revalidate
x-vercel-cache: MISS   age: 0   cache-control: public, max-age=0, must-revalidate
```

`vary: Cookie` and `x-sveltekit-page: true` confirm the page is server-rendered per request.

Every page view runs a serverless function to re-render markdown that was frozen at build time.
Nothing here is dynamic: no database, no session, no personalisation. `+page.ts` looks a slug up in
a build-time `import.meta.glob`.

TTFB measured with curl from Addis Ababa, five runs: 0.554, 0.480, 0.470, 0.472, 0.530 seconds. That
is the full connect-plus-server figure a first-time visitor pays, and it differs from the browser's
112ms because the browser reused a warm connection. Both are reported because they answer different
questions.

**Fix: `export const prerender = true`.** One line turns every route into a static file served from
the CDN edge, which removes the function invocation, the `vary: Cookie`, and most of that TTFB.
`/health` must stay dynamic. This is the highest value change on the list and the cheapest.

Static assets are cached correctly already: `/_app/immutable/*` is content-hashed and immutable.

## P2: the fonts are third party and render blocking

Three render-blocking resources, one of them on another origin:

```
blocking  fonts.googleapis.com/css2?family=Inter...&family=Newsreader...
blocking  /_app/immutable/assets/0.ChLs5r25.css
blocking  /_app/immutable/assets/posts.DV1AEe5b.css
```

Four requests go to Google (one stylesheet, three woff2). Consequences, in order of weight:

1. **A privacy leak.** Every visitor's IP address and User-Agent reach Google before the page
   paints. The site already honours Global Privacy Control in `src/lib/url-params.ts`, so leaking
   visitor data to an ad company by default contradicts its own stance.
2. A serial dependency: the stylesheet must arrive before the font files are even discovered. That
   is the 1780ms cold FCP.
3. No `preconnect` to `fonts.gstatic.com`, which would cut one round trip if Google is kept.

Self-hosting the four woff2 files in `static/fonts/` with `font-display: swap` removes the third
party, the extra origin and the privacy problem together. The subset is small: Inter 400 and 500,
Newsreader roman and italic.

## Not measured

- Field metrics of any kind. No RUM exists.
- INP, as above.
- Performance from any region other than Addis Ababa.
- Lighthouse performance score: deliberately skipped. Observer-measured vitals are better evidence
  and a single synthetic score invites treating it as production truth.
