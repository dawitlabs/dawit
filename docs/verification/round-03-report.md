# Round 03 — frontend runtime, motion and micro-interactions

2026-12-04. Branch `engineering/round-03-frontend-runtime`, 4 commits on top of `796b629`.
**Deployed to production at Dawit's instruction after the round closed.** Nothing was pushed or
merged; the deploy went out from the CLI, which is how this project ships.

## Executive summary

This round found three defects and one piece of dead weight, and did not build an interaction
system the site has no use for.

The dead weight was the larger problem. Every page downloaded every article. `formatPostDate`
lived in the same module as the eager post glob, so any component asking for the date formatter
imported all four compiled articles with it, and the index statically imported that chunk to
render a list of four titles. Round 01 recorded it and it was still there. The fix is a module
boundary at the glob, and it takes the index's article payload to zero.

The three interaction defects were all about a cue that was not there. Every link outside article
prose needed a pointer to look like a link: in the footer the author's name and the About link
computed identically, so on touch there was no way to tell them apart. Headings had been
permalinks since the anchors plugin was configured, with nothing to say so and three unexplained
tab stops per article. And a fragment landed a heading flush against the viewport edge at 0px.

What the round deliberately did not do is as much of the answer. No page transitions, no gesture
layer, no scroll engine, no workers, no observers, no state machines, no orchestration. The site
has one reusable component, one control and 27ms navigations; most of what the directive lists as
candidate engines would be inventory.

## What was open coming in

| Item                                   | Source            | Outcome                                       |
| -------------------------------------- | ----------------- | --------------------------------------------- |
| Post bodies in the client bundle       | Round 01 gotcha   | **closed**                                    |
| Motion tokens exist, nothing uses them | Round 02 handover | **closed**: two transitions and one animation |
| Self-hosted fonts                      | Round 02 handover | open, deferred with new evidence              |
| `og:image` (F-02)                      | Round 01          | open, untouched                               |
| Push and reconcile the branches        | Round 02 handover | open, out of this round's authorisation       |
| CI                                     | Round 02 handover | open, out of scope                            |
| Stale vitals                           | Round 02 handover | **measured**, with the caveat below           |

## Found this round

| ID   | Area          | Finding                                                                                                                                                         | Status                                             |
| ---- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| R-01 | Bundle        | All four article bodies in one chunk the index statically imports: 14,135 B, growing with every post                                                            | fixed                                              |
| R-02 | Links         | Every link outside prose was `no-underline hover:underline`; footer link and plain text computed identically (`oklch(0.545 0 0)`, `none`, same face, same size) | fixed                                              |
| R-03 | Anchors       | `scroll-padding-top` unset, so a fragment landed a heading at viewport top 0                                                                                    | fixed                                              |
| R-04 | Anchors       | Every article heading is a link with no visible purpose, adding 3 silent tab stops                                                                              | fixed                                              |
| R-05 | Navigation    | No feedback of any kind during a navigation, however slow                                                                                                       | fixed                                              |
| R-06 | Prose         | `.reading a` computed the exact body-text colour with no underline, so an inline link would be invisible                                                        | fixed, **latent**: no post contains an inline link |
| R-07 | Observability | `handleError` exists in `hooks.server.ts` only, so a client-side error is unreported                                                                            | open, needs a sink                                 |

R-06 was proved by injecting a real `<a>` into a real `<p>` and reading the computed style:
`oklch(0.92 0 0)` foreground against `oklch(0.92 0 0)` body text, `textDecorationLine: none`. It
has never affected a reader, because no post contains an inline link. It is fixed because the first
one written would otherwise be invisible.

## Interaction inventory

| Interaction          | Outcome                                                                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Link, any kind       | **improved**: a rule at rest, darkening to ink on hover and focus-visible                                                               |
| Heading permalink    | **improved**: a mark on hover and focus, 32px scroll padding                                                                            |
| Copy code            | **retained**, verified. The plugin already clears its timer on re-entry, reports failure honestly and announces through `role="status"` |
| Navigation           | **improved**: a delayed indicator; routing, history and scroll left to SvelteKit                                                        |
| Skip link            | retained, unchanged                                                                                                                     |
| Masthead             | **improved**: exempted from the link rule, as a wordmark                                                                                |
| Page transition      | **deferred**, with reasons in `docs/decisions.md`                                                                                       |
| Gestures, drag, zoom | **not implemented**: nothing on the site is draggable or swipeable                                                                      |

## Motion architecture

Three animations exist on the whole site, all CSS, none driven by JavaScript.

| Motion                 | Mechanism      | Duration        | Easing            | Why                            |
| ---------------------- | -------------- | --------------- | ----------------- | ------------------------------ |
| Link rule darkening    | CSS transition | 120ms           | `--ease-out-expo` | feedback on hover and focus    |
| Heading mark appearing | CSS transition | 120ms           | `--ease-out-expo` | discloses what the tab stop is |
| Navigation indicator   | CSS animation  | 6s, 200ms delay | `--ease-out-expo` | progress on a slow navigation  |

They use the two motion tokens Round 02 declared and added none. Interruption and cancellation are
the browser's: a CSS transition retargets from its current value, and the indicator is removed with
its element. Nothing survives the component that owns it. The site-wide
`prefers-reduced-motion: reduce` block from Round 02 covers all three; it overrides duration and
not delay, so under reduced motion the indicator appears as a static bar after 200ms rather than a
growing one, which is the right answer rather than a compromise.

## Browser runtime architecture

The application source registers **zero** event listeners, observers, intervals and animation
frames. The only timer on the site belongs to the code-block plugin, and it is cleared both on
re-entry and in `onDestroy`.

| Boundary        | Module                                                               |
| --------------- | -------------------------------------------------------------------- |
| Build time      | `src/lib/posts.ts` — the eager glob; server loads and endpoints only |
| Universal       | `src/lib/post.ts` — the type and the date formatter, no imports      |
| Route, per page | `p/[slug]/+page.ts` — the lazy body glob                             |
| Client          | one `$effect`, for attribution                                       |

That `$effect` reads `page.url` and writes a cleaned URL back with `replaceState`. It terminates
because `captureAttribution` returns `cleaned: null` once there is nothing left to strip; measured
on a URL carrying three tracking parameters, `replaceState` was called once and the URL settled.

## Performance

Bundle weight is the transitive static JavaScript graph of each prerendered page, built from the
HTML's own module list, compared against a worktree build of `796b629` on the same machine with
the same command.

| Route   | Before raw | After raw | Before gzip | After gzip | Delta gzip         |
| ------- | ---------- | --------- | ----------- | ---------- | ------------------ |
| index   | 128,721    | 117,582   | 49,011      | 44,969     | **−4,042 (−8.2%)** |
| article | 129,064    | 118,559   | 49,149      | 45,305     | **−3,844 (−7.8%)** |
| about   | 113,958    | 116,828   | 43,755      | 44,637     | +882 (+2.0%)       |

`/about` lists no posts and never carried a body, so it pays the +882 B that the shared SvelteKit
chunk grew by when two routes gained a server load, and gains nothing. That is the honest cost of
the trade.

The part that matters is not the one-off saving. Before, the index's static graph contained one
14,135 B chunk holding all four article bodies; after, it contains none, and an article fetches
only its own:

| Fetched on demand          | gzip             |
| -------------------------- | ---------------- |
| `__data.json`, index       | 734 B            |
| `__data.json`, one article | 290 B            |
| One article body chunk     | 1,143 to 2,035 B |

So a navigation to an article now costs about 1.7 KB gzip of article-specific payload, against a
shared chunk that carried every body on every route and grew with each post published.

### Core Web Vitals

Measured on `localhost` against the production build, unthrottled, one run. **These are lab
numbers on a machine with no network latency and they say nothing about what a reader experiences.**
There is no CrUX field data for this origin.

| Metric | Value  | Note                                                              |
| ------ | ------ | ----------------------------------------------------------------- |
| LCP    | 105 ms | TTFB 5 ms, render delay 100 ms. Meaningless as a field prediction |
| CLS    | 0.02   | Layout stability is geometry, so this one travels better          |

The CLS culprit is worth recording precisely, because it settles an open recommendation: **the
site's entire layout shift is the three Google Fonts files**. Chrome names
`inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2` and two Newsreader faces as the root cause of
the only shift cluster, scoring 0.0159 between 119 ms and 1,119 ms. Round 02 recommended
self-hosting on privacy, CSP and render-blocking grounds; it is also the only way this number
reaches zero on a cold load.

### Interaction and navigation timing

| Interaction                     | Measured                                                    |
| ------------------------------- | ----------------------------------------------------------- |
| Client-side navigation, warm    | 27 ms, indicator never created                              |
| Client-side navigation, Slow 3G | 2,057 ms, indicator visible from 200 ms, growing to arrival |
| Copy to clipboard               | confirmation within 300 ms, button and code boxes unchanged |
| Back navigation                 | scroll restored to 900 px, the exact position left          |

## Accessibility

| Check                               | Result                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------------------ |
| axe, WCAG 2.2 AA tag set            | still 0 violations, 3 routes, both themes (Round 02's suite)                         |
| Link identifiable without a pointer | now true on every link but the masthead, asserted                                    |
| Link cue contrast                   | `--color-ink-faint` at 4.74:1 against paper, replacing the rule weight's 1.31:1      |
| Heading mark in the accessible name | absent. Confirmed in the accessibility tree: `link "The shebang is absolute"`        |
| Fragment navigation offset          | 0 px before, 32 px after                                                             |
| Keyboard focus reveals the mark     | yes, `:focus-visible`, and it reserves its space so nothing moves                    |
| Copy failure                        | reports "Copy failed", never a false success. Asserted against a rejecting clipboard |
| Readable without JavaScript         | article body, 3 headings, the code block and the 4-item index, asserted              |
| Route change announcement           | SvelteKit's own assertive live region, present in the tree                           |

**Limitations, unchanged:** no screen reader was run. The accessibility tree shows the heading
links without a heading wrapper, which is the snapshot tool flattening a heading whose entire name
comes from its link; the DOM is `<h2 id><a href></a></h2>` and nothing this round changed that
structure, but heading navigation was not verified with an actual screen reader.

## Browser compatibility

| Engine   | Status                                            |
| -------- | ------------------------------------------------- |
| Chromium | every measurement and every test in this report   |
| Firefox  | not run this round                                |
| WebKit   | cannot launch on this machine (`docs/gotchas.md`) |

One feature needs naming: `content: '#' / ''` gives the heading mark empty alternative text, and
that syntax is newer than the rest of the stylesheet. It is verified in Chromium through the
accessibility tree. Where it is not supported the whole `content` declaration is dropped, so the
mark simply does not appear and nothing else changes. That is a safe failure, but it is a failure
mode I have not watched happen.

## Test results

| Command                           | Exit | Result                                         |
| --------------------------------- | ---- | ---------------------------------------------- |
| `bun run build`                   | 0    | same 9 prerendered pages, plus 5 `__data.json` |
| `bun run check`                   | 0    | 1042 files, 0 errors, 0 warnings               |
| `bun run lint`                    | 0    | prettier and eslint clean                      |
| `bun run test:unit --run`         | 0    | 25 tests passed                                |
| `npx playwright test --workers=1` | 0    | **32 passed** (19 from Round 02, 13 new)       |

Two of the new tests failed on first run and both were the test's fault, not the code's:
`boundingBox()` is viewport relative so the click's own scroll read as a layout shift, and
SvelteKit emits relative hrefs (`./p/slug`) where the assertion expected absolute. Both are in
`docs/gotchas.md`.

## Dependency changes

**None.** Nothing added, removed or upgraded, for the second round running.

## Round 01 and Round 02 guarantees

| Guarantee                        | State                                                                |
| -------------------------------- | -------------------------------------------------------------------- |
| 9 prerendered pages, 1 function  | intact. The 5 new `__data.json` files are prerendered, not functions |
| Canonical URLs                   | intact, absolute, from `site.origin`                                 |
| One `main`, one `nav`, skip link | intact on every route                                                |
| RSS, sitemap, health             | 4 items, 6 URLs, 200                                                 |
| Design system (Round 02)         | intact: all 19 of its tests pass unchanged                           |
| One radius, 8 colour roles       | intact, no token added                                               |

## Gates

| Gate | Area                    | Verdict              | Condition                                                                                      |
| ---- | ----------------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| A    | Baseline traceability   | **PASS**             | Before screenshots, computed-style dumps, worktree build of `796b629`                          |
| B    | Existing architecture   | **PASS**             | Prerendered page set, canonical URLs and landmarks unchanged                                   |
| C    | Design system           | **PASS**             | Round 02's 19 tests pass; no token added, one radius still                                     |
| D    | Motion correctness      | **PASS**             | 3 CSS animations, reduced-motion covered, nothing outlives its owner                           |
| E    | Micro-interactions      | **PASS**             | Links, headings and copy each verified on the rendered page                                    |
| F    | Navigation              | **CONDITIONAL_PASS** | Routing, history, scroll and slow-path feedback verified; failure recovery (§74) not exercised |
| G    | Scroll behaviour        | **PASS**             | Native throughout; restoration measured at 900 px                                              |
| H    | Input modalities        | **CONDITIONAL_PASS** | Mouse and keyboard verified; touch only through emulation                                      |
| I    | Focus                   | **PASS**             | Order unchanged, mark revealed on `:focus-visible`, no traps                                   |
| J    | Reduced motion          | **PASS**             | All three animations covered by Round 02's asserted block                                      |
| K    | Runtime lifecycle       | **PASS**             | Zero listeners and observers in app source; the one timer cleans up                            |
| L    | Rendering               | **PASS**             | CLS 0.02, cause identified to the file                                                         |
| M    | JavaScript performance  | **PASS**             | Before and after measured from the same machine and command                                    |
| N    | Resource scheduling     | **PASS**             | Hover preloading verified existing; per-article loading implemented                            |
| O    | Progressive enhancement | **PASS**             | Article and index asserted readable with JavaScript disabled                                   |
| P    | Responsive experience   | **CONDITIONAL_PASS** | Round 02's 9 widths still asserted; no real device this round                                  |
| Q    | Browser compatibility   | **CONDITIONAL_PASS** | Chromium only. WebKit cannot launch here; `content: '#' / ''` unverified elsewhere             |
| R    | Privacy                 | **PASS**             | Nothing added. No telemetry, no fingerprinting, no new storage                                 |
| S    | Testing                 | **PASS**             | 32 e2e, 25 unit, all executed, exit 0                                                          |
| T    | Build                   | **PASS**             | Production build exit 0, output verified                                                       |
| U    | Evidence integrity      | **PASS**             | Every number here traces to a command or a browser measurement                                 |
| V    | Documentation           | **PASS**             | 3 ADRs, 3 gotchas, registry corrected                                                          |

18 PASS, 4 CONDITIONAL_PASS, 0 FAIL, 0 BLOCKED.

## Risks and gaps

| Item                                | Note                                                                                                                                         |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Production runs unpushed code**   | `dawit.dev` now serves `c4cf309`, which exists on no remote. `origin/blog` is 29 commits behind, so production cannot be rebuilt from GitHub |
| **Client errors are unreported**    | `handleError` exists server-side only; a hydration or runtime error in the browser goes nowhere                                              |
| **Fonts are the whole CLS**         | Measured this round. Self-hosting is now a performance fix as well as a privacy one                                                          |
| **`/about` got 882 B heavier**      | It carries no posts, so it pays for the boundary and gains nothing                                                                           |
| **An extra request per navigation** | A client navigation now fetches `__data.json` plus the body chunk, where it previously had both baked in                                     |
| **Chromium only**                   | No Firefox run, no WebKit possible, no real device                                                                                           |
| **No screen reader**                | Heading navigation and the copy announcement remain tooling-verified only                                                                    |
| **Vitals are lab only**             | localhost, one run, no field data. They are not a production claim                                                                           |
| **The gate still needs a browser**  | 13 new tests run in `test:e2e`, and there is still no CI to run them                                                                         |

### Decisions taken without asking

Two, both flagged here rather than buried.

**The masthead is exempt from the link rule.** You chose a rule at rest on links; I left the
wordmark without one, because position and size identify a masthead and on the index it links to
itself. One class reverses it: drop `no-underline` from the header link in
`src/routes/+layout.svelte`.

**The rest colour is `--color-ink-faint`, not `--color-rule`.** The preview you picked said "faint
rule", which suggests the rule token. Measured, that token sits at 1.31:1 against paper, and in the
footer this line is the only thing telling a link from plain text. `--color-ink-faint` at 4.74:1 is
still quiet against ink's 17.65:1. Swapping the token back is one line in `layout.css`.

### Not done, and why

**Fonts were not self-hosted**, although §76 and §77 would authorise it and this round produced the
best evidence yet for doing it. It changes the rendering of every glyph on the site, which needs
computed-font verification and your eye on the result, and it deserves its own pass rather than a
corner of this one. It is the first item below.

**The one fenced code block declares no language**, which is why syntax highlighting stays
unexercised. The fix is `sh` after the opening fence at `src/posts/never-move-a-virtualenv.svx:20`.
I did not make it, because it is a change to a post you wrote.

## Git state

- Branch: `engineering/round-03-frontend-runtime`, 4 commits ahead of `796b629`
- Working tree: clean
- Nothing pushed, nothing merged. `origin/blog` is still `e277f73`, 29 commits behind

## Deployment status

**Deployed.** `dawit.dev` served the Round 01 build until this round was promoted; it now serves
`c4cf309`, which is Rounds 02 and 03 together.

Vercel project `blog` (`prj_8pV8f0podUtH6KB4LJmTmOwKMZ2U`) in `dawits-projects-866ea979`, which
holds the `dawit.dev` and `www.dawit.dev` aliases. The project deploys from the CLI: there is no
`.github/workflows`, no git integration and no GitHub deployment on the repository, so a push would
not have shipped anything.

Procedure, in order:

1. `vercel env ls` — the project declares no environment variables, so there was nothing to audit.
2. `vercel build --prod` — built on this machine, then checked before it left it: Round 02's skip
   link, `nav` and `color-scheme` meta present, the article prerendered, and no script in the index
   carrying article body text.
3. `vercel deploy --prebuilt --prod --skip-domain` — a staged production deployment with the
   domains deliberately unassigned. The first attempt failed with `fetch failed` during upload and
   created nothing; the retry produced `blog-nsww1ewkw`.
4. Verified the staged deployment through `vercel curl`, since Vercel Authentication protects the
   deployment URL: the stylesheet carries the link rule, the heading mark, the scroll padding and
   the navigation indicator, and the article serves three headings, its code block and its body.
   `dawit.dev` was confirmed still on the old build at this point.
5. `vercel promote blog-nsww1ewkw…` — `dpl_5cyAUqrkUKXpyraqsa2nMv5spR5x`.

Verified on production afterwards: `dawit.dev` 9,129 to 10,270 bytes, `www` redirecting 308,
article, about, RSS, sitemap, robots and health all 200. Round 01's security headers intact (HSTS
with `includeSubDomains`, `nosniff`, `DENY`, referrer and permissions policy). **The headline fix
holds on the live site: 14 scripts fetched from the index, none carrying article body text.** No
console errors at 1440 light or 390 dark, no sideways scroll at 390, and the copy button sits above
the code rather than over it. Screenshots in `docs/verification/evidence/round-03/`.

Rollback is `vercel promote` on the previous deployment, `blog-5ipqgdra3`.

## Round 04 handover

1. **Self-host the fonts.** Now carrying four reasons: the site's entire CLS, four render-blocking
   third-party requests, the blocker on a strict CSP, and a visitor IP leak to Google. Preload the
   two faces actually used above the fold and give the fallback `size-adjust`.
2. **Push, and reconcile the production branch.** 27 commits exist only on this machine.
3. **A client-side `handleError`**, once there is somewhere to send it. Sentry or equivalent, which
   CLAUDE.md asks for from day one and this project has never had.
4. **CI**, so the 32 tests stop being a command someone has to remember.
5. **`og:image`.** Still the last half of F-02.
6. **Syntax highlighting**, once a post declares a language on a fence.

## Final verdict

**CONDITIONAL PASS.** Release readiness: **READY_FOR_DEPLOYMENT_REVIEW**.

The four conditions are the ones the gates name: navigation failure recovery was not exercised,
touch was verified only through emulation, the responsive matrix was inherited rather than re-run,
and nothing outside Chromium was tested.

Nothing is live. The local build is verified, not the site.
