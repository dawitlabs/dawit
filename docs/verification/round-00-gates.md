# Round 00 completion gates and scorecard

2026-12-04, after Round 00.5 closed the build, architecture and bundle gaps that Round 00 left open.

Read with `round-00-report.md`, which holds the narrative baseline, and `findings.json`, which holds
the defect register.

## Gates

A gate's verdict is about whether the **assessment** was completed, not about whether the product is
good. A gate can pass while the thing it assessed is defective; that is the point of separating the
two verdicts at the end.

| Gate | Area                      | Verdict              | Basis, and what is missing                                                                                                                                                                                                                                                           |
| ---- | ------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A    | Repository integrity      | **PASS**             | Branch, remote, divergence, working tree, deployed commit `ab713d8` all established. Two unpushed commits confirmed and not pushed                                                                                                                                                   |
| B    | Framework architecture    | **PASS**             | Routing, rendering, load functions, hooks and boundaries documented in `sveltekit-architecture.md`. Nine route files, five nodes, four endpoints, one load function, zero rendering directives                                                                                       |
| C    | Runtime correctness       | **CONDITIONAL_PASS** | Reactivity, state ownership, hydration determinism and the effect's termination assessed from source and from served HTML. Chromium and Firefox both execute the page with zero console and page errors. Not done: a runtime profile of the effect, and any WebKit execution         |
| D    | Build verification        | **CONDITIONAL_PASS** | Eleven commands executed with exit codes and durations in `build-verification.md`. Eight green. Lint is red on the committed tree (F-22), the Vitest client project needs a manual browser install (F-23), WebKit is blocked on a stale browser build                                |
| E    | Production infrastructure | **CONDITIONAL_PASS** | DNS across four resolvers, TLS, redirects, headers and cache behaviour measured. Not resolved: the cause of the historical `www` 402, withdrawn rather than guessed. Newly found: the deployment platform is undeclared in the repo (F-20)                                           |
| F    | Functionality             | **PASS**             | Every public route verified against production, the `/demo/better-auth` 404 explained from git history rather than assumed, and eighteen previously unknown locale-prefixed URLs discovered and measured (F-18)                                                                      |
| G    | Visual experience         | **CONDITIONAL_PASS** | Nine viewport widths, light and dark preference, article and home, thirteen screenshots across two engines. Firefox and Chromium 159 now captured at 1440 and confirmed to resolve `oklch()` and `clamp()` identically. WebKit is still unphotographed and unexecutable on this host |
| H    | Performance               | **CONDITIONAL_PASS** | Reproducible synthetic baseline, warm and throttled, with weight and long-task counts. No field data exists, INP is unmeasured and unestimated, and true cold-cache mobile LCP was not isolated                                                                                      |
| I    | Accessibility             | **CONDITIONAL_PASS** | Lighthouse mobile 100 with 46 audits passed, thirteen text roles measured through canvas compositing, keyboard traversal and focus-visible inspected, target sizes measured. No screen reader, no forced-colors, no 400% zoom                                                        |
| J    | Security and privacy      | **PASS**             | Trust boundaries mapped, host-header injection tested and not exploitable, exposure probes run, dependency audit run, the single `{@html}` site reviewed. Zero environment variables are declared, so there is no secret to leak                                                     |
| K    | SEO                       | **PASS**             | Metadata verified in raw server HTML, structured data parsed, feeds and sitemap validated, canonical origin behaviour tested under a forged host. The audit is complete; what it found is not good                                                                                   |
| L    | Reliability               | **CONDITIONAL_PASS** | Failure modes enumerated and the observability blind spots named precisely, including the absent `handleError` (F-21). Local failure simulation was not performed                                                                                                                    |
| M    | Architecture registry     | **PASS**             | `capability-registry.md` classifies every capability with a status, including the ones declined on purpose and the reasoning for each                                                                                                                                                |
| N    | Evidence completeness     | **PASS**             | Every finding carries a reproduction command and an evidence level. Four machine-readable artefacts, an evidence index, and two self-corrections recorded in place rather than quietly fixed                                                                                         |

Seven gates pass outright and seven are conditional. No gate is FAIL and none is BLOCKED. Every
condition is named in the table above rather than left implied.

## Scorecard

Scored against the directive's fourteen weighted dimensions. A score is out of 10. **Provisional**
marks a dimension where verification coverage is thin enough that the number should move when better
evidence arrives.

| Dimension                        | Weight | Score | Weighted | Note                                                                                                                                                                                        |
| -------------------------------- | ------ | ----- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Architecture and correctness     | 12%    | 7.5   | 0.90     | Appropriately small and honest about what it declines. Costs: no rendering strategy declared anywhere, platform undeclared                                                                  |
| SvelteKit implementation quality | 10%    | 7.0   | 0.70     | Idiomatic runes, clean boundaries, deliberate hydration handling. Against it: scaffold left in place, three experimental flags on and unused                                                |
| Functional correctness           | 8%     | 8.0   | 0.64     | Everything a reader touches works. The locale shadow URLs are a real functional defect, not only an SEO one                                                                                 |
| Frontend design                  | 10%    | 7.5   | 0.75     | Restrained editorial identity that holds at nine widths. The code font defect is a design defect. **Provisional**: one engine, and taste is not measurable                                  |
| Reading experience               | 8%     | 6.5   | 0.52     | Typography and measure are good. Code renders in a proportional font across 19 sites in 3 of 4 posts, there is no table of contents, and no share image                                     |
| Performance                      | 12%    | 7.0   | 0.84     | LCP 436ms warm, 760ms throttled, CLS 0. Against it: zero edge caching, third-party render-blocking fonts, 1780ms cold FCP, and an archive in every page's bundle. **Provisional**: lab only |
| Security                         | 10%    | 8.0   | 0.80     | No database, no auth, no secrets, no injection vector found, the one XSS boundary handled and commented. Missing: every header but HSTS                                                     |
| Accessibility                    | 8%     | 7.0   | 0.56     | 13 of 13 contrast roles pass AA, Lighthouse 100. Against it: three 2.5.8 target failures, no `nav` landmark, no skip link. **Provisional**: no assistive technology was run                 |
| SEO                              | 5%     | 5.0   | 0.25     | Clean metadata and valid structured data, undermined by 18 duplicate indexable URLs, a duplicate `.vercel.app` origin, no `og:image` and no `hreflang`                                      |
| Reliability                      | 5%     | 3.5   | 0.18     | A health endpoint nothing polls, no rollback procedure exercised, no CI, and no way to learn that production broke                                                                          |
| Testing                          | 5%     | 3.0   | 0.15     | 12 genuinely good tests on one module; scaffold or trivial everywhere else; the two security-relevant pure functions untested                                                               |
| Privacy                          | 3%     | 7.0   | 0.21     | GPC and DNT honoured, no analytics, no first-party cookie of its own. Against it: every visitor's IP goes to Google for fonts                                                               |
| Maintainability                  | 2%     | 9.0   | 0.18     | Comments only where the code cannot speak, decisions and gotchas written down, no dead code after `e277f73`                                                                                 |
| Observability                    | 2%     | 1.0   | 0.02     | Nothing. No `handleError`, no logging, no error tracking, no real-user monitoring                                                                                                           |

**Weighted total: 6.7 / 10.**

That number describes a small site built with real care whose operational layer barely exists. The
reader-facing work scores in the sevens and eights. Everything about knowing whether it is working
scores in the ones and threes, and those four dimensions are only 14% of the weight, so the total
flatters the situation rather than exaggerating it.

Verification coverage, reported separately as the directive requires: **eleven of fourteen
dimensions rest on direct measurement**. Frontend design and reading experience carry an
irreducible element of judgement, and accessibility is scored without any assistive technology
having been run.

## Confidence

| Conclusion                                                                            | Confidence | Why, and what would change it                                                                                                                                                                                |
| ------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| No P0 defect exists                                                                   | 0.85       | Broad probing across routes, headers, injection and exposure found nothing critical. Absence of evidence over an unaudited surface; no penetration testing was authorised                                    |
| Every page is served at four self-canonicalising URLs                                 | 0.98       | Measured directly on production for six URLs, with a 404 control at `/zz/about`. Only the indexing consequence is inference                                                                                  |
| HTML is never edge-cached, and the cause is the missing prerender plus `Vary: Cookie` | 0.95       | Three consecutive MISS responses, the header captured, and the Paraglide source line that sets it read. Confidence is below 1.0 only because Vercel's cache behaviour was not tested with the header removed |
| Every page ships every post to the browser                                            | 0.97       | Built output searched for a phrase unique to each post, and both route nodes shown importing the chunk. The growth projection is arithmetic, not measurement                                                 |
| No secret can leak                                                                    | 0.9        | Zero environment variables are declared and no private `$env` import exists. A future contributor adding one changes this immediately                                                                        |
| Performance is good for real users                                                    | 0.4        | Every figure is lab data from one machine in Addis Ababa. INP is not measurable without field data. This is the weakest conclusion in the baseline and should not be relied on                               |
| Accessibility meets WCAG 2.2 AA                                                       | 0.5        | Automated checks pass and contrast was computed properly, but three target-size failures are known and no screen reader was run. Automated tooling covers a minority of the criteria                         |

## Verdict

**Audit status: PASS.** The baseline is complete, every gate has a stated verdict, every conditional
gate names its condition, and two of this round's own mistakes are recorded in place rather than
corrected silently.

**Production readiness: READY_WITH_KNOWN_LIMITATIONS.** The site is live, correct, fast in lab
conditions, accessible on contrast, and free of any critical defect. It is not production
_infrastructure_: nothing gates a push, nothing reports a failure, and one of its own test suites
does not run on a clean machine.

These two verdicts are deliberately different, and the directive is right to separate them. The
audit is finished. The product is not.
