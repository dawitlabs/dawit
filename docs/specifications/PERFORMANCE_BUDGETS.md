# Performance policy and budgets

Rewritten 2026-12-08 (R01). The previous version gated on gzip totals summed across every chunk the
build emitted. That measured the wrong thing: it charged an article for code only the account page
loads, and could not tell a script that holds first paint from an island that hydrates when scrolled
to. The Round 01 lab measurements it held are kept at the end, dated, as history.

## Principles

1. **User experience first, bytes second.** Budgets are on what a reader feels (time to see the text,
   layout stability, responsiveness, main-thread work). Byte limits are guards that fail early when
   one of those is likely to regress.
2. **Every page is charged for what it loads**, not for what the build emits.
3. **Reading never waits on script.** An article is complete, readable HTML with JavaScript off. Nothing
   above the fold waits on a script, a scroll event or a service.
4. **No animation library on a public page without a demonstrated interaction need, a measured
   benefit and a budget on the one route that uses it** (ADR 0010, amended in R01).
5. **No number from an overloaded machine.** Lab timing is recorded only with the load average beside
   it; the R01 machine ran at a load average of 4 to 9 (`uptime`, 22:34 to 23:16) from other work, so R01 records no new timing.

## Route classes

| Class                         | Routes                                 | Must hold                                                                                                                                     | Byte guards (gzip, per page)                                                     |
| ----------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **Reading**                   | articles, `/writing/`, tags, `/about/` | Full text with JS off. Lab mobile LCP ≤ 2.0 s, CLS ≤ 0.05, TBT ≤ 100 ms. Field INP p75 ≤ 200 ms once there are ≥ 50 samples                   | document 13 kB, blocking CSS 16 kB, eager JS 28 kB, deferred JS 23 kB            |
| **Home**                      | `/`                                    | Lab mobile LCP ≤ 2.5 s, CLS ≤ 0.1. Richer motion allowed (the cover tilt) while INP holds                                                     | document 10 kB, blocking CSS 12 kB, eager JS 28 kB, deferred JS 16 kB            |
| **Utility**                   | `/privacy/`, `/terms/`, 404            | As reading                                                                                                                                    | as home                                                                          |
| **Application**               | `/account/`, sign-in                   | INP ≤ 200 ms. No reading-path byte guard: server-rendered per request and not in the static output the gate reads                             | none                                                                             |
| **Interactive figures** (R02) | inside articles                        | Hydrate `client:visible` or on interaction; own TBT ≤ 50 ms at 4x CPU; static fallback carries the same information; reduced motion respected | per figure, charged only to the articles that use it (R02 adds this to the gate) |
| **Labs**                      | `/motion/`, `/studio/`                 | Not shipped. `pnpm check:output` fails a build that contains them                                                                             | n/a                                                                              |

What each guard measures (`tooling/checks/route-budgets.mjs`, run as `pnpm check:routes`):

- **document**: the HTML, inlined styles and scripts included.
- **blocking CSS**: stylesheets linked in `<head>`, which hold first paint.
- **eager JS**: module scripts, modulepreloads and `client:load` islands, with their static imports.
- **deferred JS**: islands on `client:visible`, `client:idle` or `client:media`, with their imports,
  minus anything already eager.

The older aggregate guards stay in `.size-limit.json` (`pnpm size`) as a second net.

## Measured, R01 (2026-12-08)

`pnpm check:routes` on the R01 production build (`pnpm build`, Vercel adapter), 2026-12-08. Gzip
level 9, kB = 1024 bytes.

| Route                                         | Class   | Document | Blocking CSS | Eager JS | Deferred JS |
| --------------------------------------------- | ------- | -------- | ------------ | -------- | ----------- |
| `/`                                           | home    | 8.52     | 10.30        | 24.97    | 14.25       |
| `/writing/`                                   | reading | 7.13     | 10.30        | 24.97    | 14.25       |
| `/writing/contrast-as-a-build-gate/`          | reading | 11.47    | 14.10        | 24.97    | 20.23       |
| `/writing/vite-8-ships-rolldown/`             | reading | 11.46    | 14.10        | 24.97    | 20.23       |
| `/about/`                                     | reading | 7.26     | 10.30        | 24.97    | 14.25       |
| `/privacy/`                                   | utility | 8.71     | 10.30        | 24.97    | 14.25       |
| `/tags/css/` (all 11 tag pages within 0.2 kB) | reading | 6.69     | 10.30        | 24.97    | 14.25       |

The aggregate guards (`pnpm size`, same build): public JS 53.2 / 100 kB, article CSS 14.44 / 30 kB,
home document 8.72 / 11 kB, **article document 11.74 / 12 kB (98%)**. The CSP `<meta>` added about
0.5 kB to every document. R02's sidenotes and figures will not fit under the 12 kB aggregate guard;
retire it in favour of the 13 kB reading-class document guard when R02 starts, deliberately and in
the same commit as the first figure.

What the numbers say:

- **Eager JS is the Svelte client runtime**, pulled onto every page by the theme toggle, which
  hydrates `client:load`. Module scripts do not block first paint and the article scored TBT 0 on
  Google's hardware (Dawit's PageSpeed Insights run, 2026-12-07), so it is held, not chased.
  **Opportunity, not a defect:** render the theme toggle as a plain button driven by a few lines of
  inline script (hashed into the CSP like the theme initialiser) and the account control behind a
  "has a session" hint cookie, and an anonymous reader's eager JS drops toward zero. Do it if INP or
  TBT ever regress, or when R02 adds figures and the runtime is needed anyway.
- **The article document** (11.5 kB) includes the CSP `<meta>` with its hashes, new in R01.

## Lab and field status

| Metric                     | Status                                                                                                                                         |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Article, Lighthouse mobile | 100 / 100 / 100 / 100, LCP 1.1 s, TBT 0, CLS 0 (Dawit's PageSpeed Insights run on production, 2026-12-07 23:11, before R01)                    |
| Home, writing, about       | 96 / 97 / 97 local A/B medians of 3, before `295925a` (`docs/design/apex/PERFORMANCE.md`)                                                      |
| R01 lab timing             | **Not measured.** Load average 4 to 9 from other sessions throughout (`uptime` readings during R01); a number from that machine would be noise |
| CLS in the browser suite   | Asserted by `performance.spec.ts` on every run                                                                                                 |
| Field (LCP, INP, CLS p75)  | **None.** Collection is built and off (`docs/runbooks/observability.md`). Expect "insufficient samples" for weeks after it is switched on      |

## History: Round 01 lab measurements (2026-12-05)

Measured in Chromium against `astro preview` on localhost, `/writing/vite-8-ships-rolldown/`, raw
output in `docs/evidence/round-01/performance.json`. Superseded by APEX and R01; kept for the trend.

| Metric          | Round 01                                                                       |
| --------------- | ------------------------------------------------------------------------------ |
| LCP / FCP       | 244 ms / 244 ms (local, no network latency)                                    |
| CLS             | 0                                                                              |
| Requests        | 8                                                                              |
| Transfer        | 148,797 B, of which fonts 120,564 B (81%); fixed by subsetting in Round 02     |
| JS (size-limit) | 15.46 kB gzip                                                                  |
| Build           | 7.794 s ± 0.195 s, peak RSS 455.3 MiB (hyperfine, 3 runs)                      |
| Dev server      | 10.5 s cold, 8.0 s warm to first page; `bundledDev` not faster on this machine |
