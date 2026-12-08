# BLOG APEX R00: state reconciliation and product excellence audit

Date: 2026-12-08. Read-only. No source file changed, nothing committed, pushed or deployed.
The only files written are this report and the screenshots beside it (`docs/audit/R00/`, untracked).

**Overall verdict: CONDITIONAL PASS.** The reading product is real, fast, accessible by automated
measure, and has a coherent editorial identity. Several things block "world-class":

- **Content.** Three short articles, about 1,900 words in total.
- **No way to write interactive technical articles.** There is no MDX, no figure or diagram system,
  and no component kit for interactive explanations.
- **No observability.** Production holds reader accounts and comments, with no error tracking and
  no health check.
- **Docs contradict the code.** The roadmap, README, product requirements and security docs
  describe a site that no longer exists.

**Recommended next round: R01, "Reconcile and harden"** (Phase E, WS-1 to WS-4). It is small, it is
a prerequisite for accepting more reader input, and the Content Security Policy has to land before
the interactive-article work (R02) adds islands and inline scripts.

---

## How this was measured

| Evidence                     | Method                                                                                                                                                                       | Validity                                                                                                                                                |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gates                        | `pnpm lint`, `fmt:check`, `typecheck`, `test`, `deps:validate`, `knip`, `build`, `size`, each run alone with its own exit code captured                                      | Valid. The browser suite (`test:e2e`) was **not run**: it needs a preview server on port 4322 plus local Postgres, and starting a server needs approval |
| Screenshots, axe, overflow   | Playwright with system Chromium against **production** `https://dawit.dev`, 8 routes x 2 themes x 390/768/1440, axe-core 4.14.1 (WCAG 2.0 to 2.2 A/AA tags) at 390 and 1440  | Valid. Output in `docs/audit/R00/screens/`, raw results in `screens/report.json`                                                                        |
| HTTP, headers, SEO files     | `curl` against production                                                                                                                                                    | Valid                                                                                                                                                   |
| Production env               | `vercel env ls production`, **names only**, no values read                                                                                                                   | Valid                                                                                                                                                   |
| Server code                  | Read by one subagent and spot-checked by me against the cited lines                                                                                                          | Every finding below is labelled CONFIRMED (code or behaviour read) or RISK (plausible, not proven)                                                      |
| Lighthouse / Core Web Vitals | **Not re-measured.** PageSpeed Insights' anonymous daily quota was exhausted, and local load average was 12 to 19 from other sessions (Swift builds, Python training, `tsc`) | Timing numbers from this machine today would be noise, so none are reported. The figures quoted below are the repo's own, dated and attributed          |

---

## Phase A: repository reconciliation

### State

| Item            | Finding                                                                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Branch          | `fix/article-perf-and-session-limit` @ `9803836`, pushed to its remote branch. It is `origin/main` (`295925a`) plus one docs commit that is **not merged to `main`** |
| Working tree    | Clean. No untracked files outside ignored build output and evidence                                                                                                  |
| Local `main`    | **Stale.** Local `main` = `bd82d24`, 21 commits behind `origin/main`. Production deploys from `origin/main`, so this is harmless but misleading                      |
| Merged branches | `feat/apex`, `feat/sign-in-icons`, `feat/accounts-and-legal-pages`, `round-02-design-engineering` are 0 commits ahead of `origin/main` and can be deleted            |
| Stash           | `stash@{0}`, on `feat/accounts-and-legal-pages`: a re-measured `docs/evidence/round-01/performance.json` from 2026-12-06. Superseded and safe to drop (Dawit's call) |
| Production      | `origin/main` -> Vercel git integration -> `dawit.dev`. HEAD's only extra commit is docs, so **production = HEAD's code**                                            |
| CI              | **None.** No `.github/`. Every gate runs only when someone runs it locally                                                                                           |
| Repo weight     | `docs/` is 311 MB on disk and 15 MB tracked. Most of the bulk is ignored evidence PNGs                                                                               |

### Gates, run today against HEAD

| Gate                | Result                                                                                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `lint` (oxlint)     | PASS                                                                                                                                                                                                   |
| `fmt:check` (oxfmt) | **FAIL**, 7 files. The same 7 that ROUND_03 already records as pre-existing: 2 Drizzle meta JSON, `api/comments.ts`, `api/library.ts`, `participation.spec.ts`, `collect-build-output.mjs`, one mockup |
| `typecheck`         | PASS (tsc + astro check + svelte-check, warnings as errors)                                                                                                                                            |
| `test`              | PASS: 98 design-token tests and 32 Shiki theme tests. **Zero unit tests for `lib/server`**                                                                                                             |
| `deps:validate`     | PASS                                                                                                                                                                                                   |
| `knip`              | PASS                                                                                                                                                                                                   |
| `build`             | PASS                                                                                                                                                                                                   |
| `size`              | PASS: public JS 49.51 / 100 kB, article CSS 14.39 / 30 kB, home HTML 8.24 / 11 kB, article HTML **11.24 / 12 kB** (94% of budget), motion lab 56.4 / 60 kB JS                                          |
| `test:e2e`          | **Not run** (see method). ROUND_03 records 173 of 173 on 2026-12-07                                                                                                                                    |

`pnpm verify` therefore exits non-zero today, on formatting alone.

### Rounds: the 28-round roadmap against what was actually built

The roadmap (`docs/ROADMAP.md`) still says "Round 01 is complete" and "Next: Round 02". Work did not
follow its numbering. It went through design rounds 02, 02B, 02C, 02D, 02E, 02F and 03 (APEX), and
pulled parts of roadmap rounds 04, 05, 07, 13 and 19 forward without journals.

| Roadmap round                                                     | Status                   | Evidence                                                                                                                                                                             |
| ----------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01 Foundation                                                     | **Done**                 | `ROUND_01.md`, gates                                                                                                                                                                 |
| 02 Design system package + CSS                                    | **Partial**              | The interaction system landed (02E) and tokens are complete. No `packages/design-system`, no `/studio/design-lab`, no `CSS_INTERACTION_RESEARCH.md` or `CSS_RENDERING_BENCHMARKS.md` |
| 03 `apps/api` (Hono, Effect, oRPC, Sentry, health)                | **Not done, superseded** | The API lives in Astro endpoints (`apps/web/src/pages/api/*`). No Sentry, no health endpoint                                                                                         |
| 04 Authoritative data                                             | **Done, no journal**     | Neon Postgres + Drizzle, 3 migrations, journal matches schema (`7d1f79d`)                                                                                                            |
| 05 Identity                                                       | **Partial, no journal**  | Better Auth with GitHub + Google live. Email/password exists in code but is **off in production** (no mail). No OpenFGA                                                              |
| 06 Studio and content types                                       | **Not started**          | `/studio/*` routes are rejected design prototypes, not an authoring studio                                                                                                           |
| 07 Community                                                      | **Partial, no journal**  | Comments, reactions, saved articles, reading history. No moderation path. No Electric or TanStack DB                                                                                 |
| 08 to 12 (events, durable execution, media, search service, edge) | **Not started**          | Search exists as a client-side JSON index, not the Tantivy service                                                                                                                   |
| 13 Performance                                                    | **Largely done early**   | Font subsetting (02), APEX JS halving, article mobile Lighthouse 100 (Dawit's PageSpeed Insights run, 2026-12-07)                                                                    |
| 16 Observability                                                  | **Not started**          | Nothing. Dawit's own standard requires it from day one                                                                                                                               |
| 17 Newsletter                                                     | **Not started**          | No code at all                                                                                                                                                                       |
| 19 Deployment                                                     | **Done early**           | Live on Vercel since 2026-12-06                                                                                                                                                      |
| 20 to 28                                                          | Not started              |                                                                                                                                                                                      |

**Missing journals:** round 02 (first homepage), 02D (the image-approved homepage), and the
accounts, comments and legal-pages work (`7d1f79d` to `bd82d24`, `f047db4` to `a0bfe39`).

### Docs that contradict the code (CONFIRMED)

| Document                                                                      | Says                                                                                                                        | Reality                                                                                                                         |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `README.md`                                                                   | "Round 01 of a long build", 15.46 kB JS, 44 tests                                                                           | Post-APEX: 49.51 kB budgeted JS, 130 unit tests, accounts and comments live                                                     |
| `docs/ROADMAP.md`                                                             | Round 01 complete, Round 02 next; `/about` blocked                                                                          | See the table above. `/about` is built from Dawit's own words                                                                   |
| `docs/specifications/PRODUCT_REQUIREMENTS.md`                                 | "Full-text RSS: Verified"                                                                                                   | `/rss.xml` carries `description` only; 0 `content:encoded` (`rss.xml.ts`)                                                       |
| same                                                                          | About "Blocked", Account "Round 05", community "Rounds 05 to 07"                                                            | All three are built                                                                                                             |
| `docs/architecture/SECURITY_ARCHITECTURE.md`, `docs/security/THREAT_MODEL.md` | No server, no database, no sessions, no user input; `__Host-` cookie; per-account progressive rate limits; moderation queue | Postgres, Better Auth, comments; `__Secure-` cookie with a 30-day session; per-IP, per-instance in-memory limits; no moderation |
| `docs/adr/0009-postgres-as-sole-authority.md`                                 | "No database exists"                                                                                                        | It exists                                                                                                                       |
| `apps/web/src/site.ts:6-8, 51-53`                                             | About page "not built yet"; tagline approved in `approved-homepage.png`                                                     | About is built; that image is superseded (APEX)                                                                                 |
| `docs/design/apex/PROGRESS.md`                                                | "GFM footnotes... unused in content"                                                                                        | `vite-8-ships-rolldown.md:92` uses one                                                                                          |
| `docs/gotchas.md`                                                             | Two sections on the same Lightning CSS `animation-timeline` trap (lines 104 and 216)                                        | Duplicate                                                                                                                       |

Following the global rule: where docs and code disagree on a convention, the code wins. Where a doc
states a **security or data-safety rule the code breaks** (moderation, progressive rate limits,
"user data deletable from day one"), the doc wins and the code is flagged in Phase D.

**Phase A classification: FAIL on documentation, PASS on repository hygiene.** The tree is clean
and production matches HEAD, but anyone planning from `ROADMAP.md` would plan the wrong work.

---

## Phase B: public product audit (production, screenshots in `screens/`)

Routes captured: `/`, `/writing/`, `/writing/contrast-as-a-build-gate/`, `/about/`, `/account/`
(signed out), `/tags/css/`, `/privacy/`, a 404. Light and dark at 390, 768 and 1440, plus
`state-*` captures: the article with JavaScript off, search open on desktop, and search from the
phone tab bar. Full-page captures show the fixed grain layer as a tone band at one viewport height,
and the fixed tab bar mid-page. Both are artefacts of full-page capture, not defects
(`foundation.css:163`).

### Measured across the matrix (`screens/report.json`)

| Check                                                  | Result                                                                                                                                                         |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| axe-core, 32 runs (8 routes x 2 themes x 390 and 1440) | **0 violations**                                                                                                                                               |
| Horizontal overflow, 48 captures                       | **None** (the `-15` in the log is the scrollbar)                                                                                                               |
| Console errors                                         | None, except the 404 page's own document status, which is correct                                                                                              |
| Article with JavaScript off                            | 715 words of `main` present, readable in full (`state-article-nojs-390-full.png`)                                                                              |
| Search                                                 | Ctrl K opens it on desktop; "contrast" returns 1 result; the phone tab bar opens it                                                                            |
| Where an article's first paragraph starts              | **1.29 to 1.42 screens down at 390 px**, 1.08 to 1.20 at 768 px, on all three articles                                                                         |
| JS on a reading page (compressed, as transferred)      | about **44 kB** across 10 requests. Of that, 21.6 kB is the Svelte client and 12.1 kB the auth client, which load for every anonymous reader to draw "Sign in" |

### Findings by area

**Visual identity, typography, composition: PASS.**

- B refined is coherent on every route and in both themes: paper and warm-black grounds, one ink,
  ultramarine kept for state, the double-rule masthead, ruled section heads instead of cards, and
  code set as numbered exhibits.
- The cover objects (`8`, `4.5:1`, `6`, and `404` on the error page) are a genuine signature and
  look like none of the reference sites.
- Display type is tight and confident, and the 58ch measure holds everywhere.
- It does not read as a component library or as AI-generic.

**Editorial readability: CONDITIONAL PASS.** Weaknesses, all seen in the captures:

- **B1 Thin catalogue reads as launch day.** Three articles, every one dated 5 Dec 2026 and every
  one "3 min". The front page leads with the _oldest_ piece (`featured: true` on Vite 8), and the
  same piece appears again as one of the three index rows below it.
- **B2 The phone fold delays the text.** Cover object, callout legend and the contents box come
  before the first paragraph (measurements above). The cover is the identity, so this is a
  trade-off to rebalance, not a defect to delete.
- **B3 Callout anchors drift at tablet width.** At 768 px, callout 1 on the contrast article
  points at blank space left of the "4" (`article-light-768.png`). At 1440 it lands on the glyph.
  The anchor is a fraction of the frame while the glyph is sized in `cqw`, so the two can diverge.
- **B4 The article's right column is nearly empty.** It holds "Number 03 of 3" and a list of the
  other two articles. That is the natural home for sidenotes (R02).
- **B5 "Join in" never resolves without JS.** The server render is "Checking whether you are
  signed in…" with `aria-busy` (`Participation.svelte:148`). Confirmed present with scripting off.
  With JS on it hydrates `client:visible`, so this also shows in any capture that never scrolls.
- **B6 About repeats the front page.** The same verbatim quote and intro appear on both. That
  leaves About as a name, one sentence, a quote and a colophon: no work, no contact route except
  the privacy page. It is blocked on Dawit's own words, correctly.
- **B7 The colophon claims "nine gates that all have to pass".** Formatting fails today and no CI
  enforces any gate (D3).

**Navigation and information architecture: CONDITIONAL PASS.**

- Desktop has an always-visible search field, Writing, About, the theme switch and the account
  control. Tablet folds search to an icon. Phone uses a five-tab bar that tucks away on scroll.
  All of it works in the captures.
- Gaps: no `/tags/` index (404), no series, related reading is just "the other articles", and
  search has no no-JS fallback.
- With search open from the phone tab bar, the tab bar still marks **Home** as current.

**Discovery and URLs: CONDITIONAL PASS.**

- `/writing/<slug>/` is clean, and canonicals are absolute.
- Tag pages holding one article are noindexed and kept out of the sitemap on purpose.
- RSS carries excerpts, not full text.
- The old `/p/` URLs 404 (D17).

**Code presentation: CONDITIONAL PASS.**

- "Exhibit N · TypeScript" plates, Shiki in both themes, wrapping instead of scrolling on phones
  (ADR 0012), and a copy control.
- Missing for technical teaching: filename, line highlighting, diff, inline annotations.
- Plain output blocks are labelled "Text", which reads as a placeholder.

**Technical illustrations: FAIL.** No article contains a figure, image or diagram. The cover
object is the only illustration system.

**Dark and light: PASS.** Both are deliberate: warm black rather than navy, and dark reading
gets more leading. One RISK: the paper-grain layer (`foundation.css:163`) is a fixed overlay at
toast z-index and 0.32 opacity above all content. The contrast gate measures tokens without it.
The effect is likely negligible, but it has not been measured.

**Animation and interaction feedback: not re-verified.** Screenshots cannot judge motion.
MOTION_SYSTEM.md and the e2e interaction specs (press, theme, reading rule, reduced motion) are
the evidence. A hands-on pass on a real phone is still outstanding (ROUND_03 says the same).

**Accessibility: CONDITIONAL PASS.**

- Automated results are clean (above). ACCESSIBILITY.md records focus visibility on every stop and
  44 px targets.
- Untested, as before: screen readers, 200 and 400% zoom, text-spacing overrides, and signed-in
  flows.

**Loading, empty and error states: CONDITIONAL PASS.**

- The 404 is excellent: its own cover object, search, archive and front-page exits, and the latest
  article (`404-dark-1440.png`).
- The signed-out account page states its purpose plainly.
- Weak spots: B5 above. The comment thread's API error state was not exercised.

**Search: CONDITIONAL PASS.** Fast, and keyboard-first on desktop. It shows all three articles
before any query (fine at this size). There is no way to search with scripting off.

**Authentication: CONDITIONAL PASS.**

- GitHub and Google only, clean and honest copy (`account-light-390-full.png`).
- Email sign-in is off because production has no mail (D2).
- That same page promises "Hear by email when someone answers you", which **cannot happen today**.

**Newsletter: FAIL.** None exists. RSS is the only subscription path.

---

## Phase C: performance policy correction

### What is true today

| Measure                                   | Value                                                                                                       | Source                                                             |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Article, mobile, Google hardware          | Lighthouse 100/100/100/100, LCP 1.1 s, TBT 0, CLS 0                                                         | Dawit's PageSpeed Insights run, 2026-12-07 23:11, `PERFORMANCE.md` |
| Home / writing / about, mobile, local A/B | 96 / 97 / 97 (medians of 3)                                                                                 | `PERFORMANCE.md`, before `295925a`                                 |
| Public JS, every chunk the build emits    | 49.51 kB gzip                                                                                               | `pnpm size`, today                                                 |
| Field data (CrUX, RUM)                    | **None**                                                                                                    | CrUX has too few visits; the site has no RUM                       |
| INP                                       | **Never measured**                                                                                          | It is a field metric, and there is no field collection             |
| JS a reading page actually loads          | about 44 kB compressed, 10 requests: Svelte client 21.6 kB, auth client 12.1 kB, the rest under 2.3 kB each | Production, Playwright, today (`screens/report.json`)              |
| Render-blocking CSS                       | 2 stylesheets on the article (`_..B6beGObj.css`, `BaseLayout.DqiIJXku.css`)                                 | Production HTML; PageSpeed Insights estimated 420 ms, unscored     |

### The policy problem

The current gates are **gzip aggregates**, and the size gate's names say so: "every chunk the build
emits". A gzip total is a proxy. It cannot tell a 30 kB island that loads on interaction from a
30 kB script that blocks first paint, and it charges an article for every other page's chunks.
Under that policy, an interactive explainer on one article would count against every article.

ADR 0010 ("no animation library on a public page") **was not a gzip decision**, and it should stay.
It removed GSAP and Lenis because they hid content until scroll and cost 581 to 1,042 ms of TBT.
Those are real product harms. What should change is the **framing**: "no library" should become
"no library without a measured budget on the route that uses it".

### Proposed policy (amend ADR 0010, rewrite `PERFORMANCE_BUDGETS.md`)

Budgets by **route class**, gated on user-facing metrics first and bytes second:

| Class                                 | Must hold                                                                                                                                                         | Bytes are a guard, not a goal                                           |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Reading** (articles, index, tags)   | Full text with JS off. LCP ≤ 2.0 s lab mobile, CLS ≤ 0.05, TBT ≤ 100 ms, INP p75 ≤ 200 ms once field data exists. Nothing above the fold waits on script          | Base JS per page, measured on the page and not as the sum of all chunks |
| **Interactive figures** (new, R02)    | Each figure hydrates `client:visible` or on interaction. Its own TBT ≤ 50 ms at 4x CPU. The static fallback carries the same information. Respects reduced motion | Per-figure budget, charged only to articles that use that figure        |
| **Front page**                        | LCP ≤ 2.5 s, CLS ≤ 0.1. Richer motion is allowed (the cover tilt) if INP holds                                                                                    | Document ≤ 11 kB                                                        |
| **Application** (`/account`, sign-in) | INP ≤ 200 ms. No reading-path budget applies                                                                                                                      | Loose                                                                   |
| **Lab** (`/motion/`, `/studio/`)      | Not shipped to readers (see WS-2)                                                                                                                                 | n/a                                                                     |

### Where reading-page bytes go, and whether that matters

About 34 of a reading page's 44 kB of JS exist to draw the account control. That covers every
anonymous reader, who is nearly everyone. The control hydrates `client:media` and is not on the
critical path, and the article scored TBT 0 on Google's hardware, so under the policy above this
is **not a defect**. It is the first place to look if INP or TBT ever regress.

The cheap fix keeps the feature: set a non-HttpOnly `has_session=1` hint cookie at sign-in, render
"Sign in" as a plain link, and hydrate the account islands only when the hint is present. (The
session cookie itself is HttpOnly, so script cannot read it.)

### Unnecessary dependencies (intentional functionality preserved)

- `gsap`, `lenis`, `popmotion`, `animate.css`, `magic.css` and `@animxyz/core` are runtime
  `dependencies` of `apps/web`, but only the `/motion/` lab imports them (`lib/motion-lab.ts:1-4`,
  `motion.astro:15-18`). None reaches a reading page. The lab was built to let Dawit choose, and
  that choice is still open (memory: motion libraries installed). **Keep them until he picks;**
  then delete what loses. `popmotion` has been superseded by `motion`. I believe it is no longer
  maintained, but that is not verified.
- Four packages use `^` ranges outside the catalog: `@iconify-json/{logos,lucide,simple-icons}`
  and `unplugin-icons`. Pin them in the catalog.

**Phase C classification: CONDITIONAL PASS.** Lab performance is excellent. INP and field
performance are unknown, and the budget policy measures the wrong thing for what R02 needs.

---

## Phase D: engineering audit

Severity follows the global standard. No critical findings.

| #   | Finding                                                                                                                                                                                                                                                                                                                                                                                                    | Label                         | Sev      |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | -------- |
| D1  | **No error tracking, no health endpoint, no RUM.** Unhandled database errors in the API routes become Astro 500s that nothing reports. Logging is two `console.error` JSON lines (`mail.ts:94`, `notifications.ts:68`)                                                                                                                                                                                     | CONFIRMED                     | **high** |
| D2  | **The reply-email promise is inert in production.** `/account` says "email when someone answers you", and the dashboard has a `notifyOnReply` toggle (`AccountDashboard.svelte:111-119`). But production has no `RESEND_API_KEY` or `MAIL_FROM_ADDRESS` (Vercel env names), and `notifyReply` returns early when `!hasMail` (`notifications.ts:35`). A control that does nothing breaks the PRD's own rule | CONFIRMED                     | **high** |
| D3  | **No CI.** No `.github/`. `pnpm verify` is red on formatting and nobody would know                                                                                                                                                                                                                                                                                                                         | CONFIRMED                     | high     |
| D4  | **Deleting a user deletes other readers' replies.** `comment.author_id` and `comment.parent_id` both `ON DELETE CASCADE` (`schema.ts:111-118`)                                                                                                                                                                                                                                                             | CONFIRMED                     | medium   |
| D5  | **No account deletion path.** The privacy page says to email Dawit (`privacy.astro:150-153`); Better Auth `deleteUser` is not enabled. Fix D4 first                                                                                                                                                                                                                                                        | CONFIRMED                     | medium   |
| D6  | **Avatar and name are free-form.** Better Auth's built-in `/update-user` takes any `image` value and an uncapped `name`; `CommentThread.svelte:203-206` renders that image as `<img src>` for every reader of the thread. That allows a tracking pixel or an impersonating name                                                                                                                            | CONFIRMED                     | medium   |
| D7  | **No Content-Security-Policy.** The site stores and renders user HTML (sanitised) and user avatar URLs. `vercel.json` sets HSTS, nosniff, Referrer-Policy, XFO and Permissions-Policy, but no CSP                                                                                                                                                                                                          | CONFIRMED                     | medium   |
| D8  | **Auth rate limits live in each instance's memory.** No `storage` is set in `auth.ts:125-141`, so each Fluid Compute instance counts on its own                                                                                                                                                                                                                                                            | CONFIRMED config; effect RISK | medium   |
| D9  | **No moderation.** Status `'hidden'` exists in the schema (`schema.ts:186`) and nothing writes it. The PRD and threat model promise moderation                                                                                                                                                                                                                                                             | CONFIRMED                     | medium   |
| D10 | Reactions, library and preferences have no rate limit. The comment limit's count-then-insert can race (`participation.ts:80-85`)                                                                                                                                                                                                                                                                           | CONFIRMED / RISK              | low      |
| D11 | Dead rate-limit rule: `"/forget-password"` (`auth.ts:132`) matches no Better Auth 1.7.29 route. The stricter built-in default applies, so there is no exposure                                                                                                                                                                                                                                             | CONFIRMED                     | low      |
| D12 | Comment `h4`-`h6` get slugged `id`s after sanitisation, which can collide with article anchors; contradicts `comments.ts:47-48`                                                                                                                                                                                                                                                                            | CONFIRMED                     | low      |
| D13 | `/motion/` is `index, follow` and disallowed in `robots.txt`, so a crawler cannot see a noindex even if one is added. `/studio/round-02b/` and `/studio/round-02c/` (rejected designs) are publicly served; they are noindexed                                                                                                                                                                             | CONFIRMED                     | low      |
| D14 | `/about` and `/about/` (and other routes) both return 200 with no redirect. The canonical tag resolves it, so this is low                                                                                                                                                                                                                                                                                  | CONFIRMED                     | low      |
| D15 | Production carries integration-injected secrets the code never reads (`AWS_*`, `NEON_AUTH_*`, `NEON_AI_GATEWAY_TOKEN`, `VITE_NEON_AUTH_URL`). Unused secrets widen exposure                                                                                                                                                                                                                                | CONFIRMED (names only)        | low      |
| D16 | Code comments name the wrong CSRF mechanism (`auth.ts:157-159`). Protection actually comes from Astro's `checkOrigin` plus SameSite=Lax, and it is adequate                                                                                                                                                                                                                                                | CONFIRMED                     | low      |
| D17 | The old SvelteKit posts at `/p/<slug>` return 404 (`/p/hello-world` checked). Port, redirect or retire them: still open since 2026-12-06                                                                                                                                                                                                                                                                   | CONFIRMED                     | low      |

**Checked and sound:**

- Password minimum 12 plus the breach check.
- OAuth providers are enabled per key pair.
- Account linking requires a verified local email.
- Comments are sanitised before storage (raw HTML dropped).
- Ownership is taken from the session on every write; delete checks the author in `WHERE`.
- The reaction unique constraint exists.
- Indexes cover the queries the code runs; the migrations journal matches the schema.
- Pool `max: 4` with `attachDatabasePool`.
- Errors returned to clients are generic.
- Mail logs exclude the recipient.
- JSON-LD `Person` and `Organization` graph, per-article OG images, a canonical on every page, and
  thin tag pages noindexed and left out of the sitemap (deliberate).
- `X-Robots-Tag: noindex` on `*.vercel.app`.

**Tests.** Negative tests exist for anonymous comment and reaction posts, unverified commenting,
cross-user delete, XSS stripping, idempotency, depth and the comment rate limit.

Missing:

- anonymous DELETE;
- an unverified reaction;
- oversized bodies and malformed slugs or ids;
- a reply whose parent is on another article;
- a cross-origin POST getting Astro's 403;
- an authenticated preference change;
- any test of `notifyReply`.

The browser suite needs local Postgres and **never skips when it is missing**.

**Phase D classification: CONDITIONAL PASS.** Nothing critical, and the authorisation model is
sound. D1 to D3 fail Dawit's own day-one standard.

---

## Phase E: implementation programme

This extends the roadmap; it does not replace it. Workstreams map onto roadmap rounds where they
exist. The first deliverable of WS-1 is to **rewrite `ROADMAP.md` in this numbering**, so there is
one plan again.

### Sequence

| Round                                | Purpose                                                                      | Depends on                                                     |
| ------------------------------------ | ---------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **R01 Reconcile and harden** (next)  | One true plan, green gates in CI, observability, the security and data fixes | Nothing. Dawit decides D2 (mail) before WS-4 starts            |
| **R02 The technical article engine** | Interactive, illustrated technical articles: the product leap                | R01's CSP and CI. Needs one article from Dawit to carry it     |
| **R03 Discovery and subscription**   | Tags index, series, full-text RSS, newsletter, moderation                    | R01 WS-4 (mail decision). R02 (series need the article engine) |
| Content (continuous, Dawit)          | Long-form articles. Nothing else moves "world-class" as much                 | None. It is the main constraint                                |

Roadmap rounds 08 to 12 and 20 to 28 (events, durable execution, the media pipeline, the search
service, edge, AI) stay in the roadmap **but behind demand**. With 3 articles and no traffic data,
none of them has a measured need. Re-plan them once RUM and content volume say so.

---

### R01: Reconcile and harden

#### WS-1 Re-baseline the plan and the docs (P0, no dependencies)

- **Current:** see the Phase A drift table. The roadmap numbering no longer matches the work.
- **Weakness:** planning from the docs produces the wrong next step. Two security docs describe a
  site with no user data.
- **Change:**
  - Rewrite `ROADMAP.md` with a status column per round and this R00 to R03 sequence.
  - Bring `README.md`'s status table up to date from commands.
  - Correct `PRODUCT_REQUIREMENTS.md`, `SECURITY_ARCHITECTURE.md`, `THREAT_MODEL.md` and ADR 0009.
  - Write one retro journal for the accounts and comments work.
  - Fix the stale comments in `site.ts` and the duplicate gotcha.
  - Make the About colophon's "nine gates that all have to pass" true (WS-2), or reword it.
- **Files:** `README.md`, `docs/ROADMAP.md`, `docs/specifications/PRODUCT_REQUIREMENTS.md`,
  `docs/architecture/SECURITY_ARCHITECTURE.md`, `docs/security/THREAT_MODEL.md`,
  `docs/adr/0009-*.md`, `docs/gotchas.md`, `apps/web/src/site.ts`, `apps/web/src/lib/colophon.ts`,
  a new `docs/engineering-journal/ROUND_02G_ACCOUNTS.md`.
- **Acceptance:**
  - Every row of the Phase A drift table is resolved.
  - `grep -ri "no database exists\|full-text RSS" docs` returns only true statements.
  - Every number in the README names the command that produced it.
- **Verify:** a reviewer pass over the diff against this report's table.

#### WS-2 Gates green, enforced in CI, prototypes off production (P0)

- **Current:** `pnpm verify` is red on formatting. There is no CI. `/studio/*` (rejected designs)
  and `/motion/` ship to production.
- **Change:**
  - `oxfmt` the 7 files.
  - Add a GitHub Actions workflow for lint, fmt, typecheck, test, build, size, deps and knip, plus
    e2e against a Postgres service container. The repo is public, and Actions on standard runners
    is free for public repos (my understanding; verify on GitHub's billing page before relying on it).
  - Make the e2e suite fail with a clear message when Postgres is unreachable.
  - Exclude `/studio/**` and `/motion/` from production builds (an env-gated route, or move them
    under `docs/design/`), so robots and meta stop contradicting each other.
- **Files:** `.github/workflows/ci.yml` (new), the 7 formatting files,
  `apps/web/src/pages/studio/**`, `apps/web/src/pages/motion.astro`, `robots.txt.ts`,
  `tests/e2e/participation.ts`, `playwright.config.ts`.
- **Acceptance:**
  - `pnpm verify` exits 0.
  - CI is a required check on `main`.
  - A deliberately unformatted file fails CI (made to fail before it is trusted).
  - `/studio/round-02c/` returns 404 on a preview deployment.
- **Verify:** CI run links; `curl` the preview.

#### WS-3 Observability from day one (P0)

- **Current:** none (D1).
- **Change:**
  - Error tracking with source maps and PII scrubbing (Sentry's free tier is the default; read the
    current price first).
  - `GET /api/health`: database ping with a timeout, `no-store`, 200 or 503.
  - Structured logs with an `event` key and no PII.
  - Field Core Web Vitals including INP: `web-vitals` posting to a first-party endpoint (free), or
    Vercel Speed Insights if the Hobby allowance covers it (verify).
- **Constraint:** the privacy page promises readers "no analytics, no tracking pixel, no
  advertising and no third-party script on any article" (`privacy.astro`, "Reading"). So:
  - Error tracking goes **server-side only** (API routes and functions). The client SDK stays off
    reading pages.
  - Web Vitals go to a **first-party, cookieless, aggregate-only** endpoint (route, metric, value,
    no identifiers).
  - The privacy page is updated in the same commit to say exactly what is collected. If Dawit
    prefers to keep the promise as worded, field INP stays unmeasured, and that is a trade he makes.
- **Files:** `astro.config.ts`, `apps/web/src/pages/api/health.ts` (new), `privacy.astro`,
  `apps/web/src/lib/server/log.ts` (new), `BaseLayout.astro`, `.env.example`.
- **Acceptance:**
  - A thrown error on a preview reaches the tracker with a readable stack and no email in the payload.
  - Health returns 503 with a wrong `DATABASE_URL`.
  - INP p75 is readable for at least the article route within 7 days of release.
- **New dependencies to flag:** `@sentry/astro`, `web-vitals`.

#### WS-4 Security and data fixes (P0 for D2, D4 and D6; P1 for the rest)

- **D2, mail (Dawit's decision):**
  - **Either** verify the sending domain in Resend and set `RESEND_API_KEY` and
    `MAIL_FROM_ADDRESS` in production (free tier; this also turns on email sign-in),
  - **or** render the notification toggle and the "hear by email" line only when `hasMail`.
- **D4 then D5:**
  - A rollbackable migration: `parent_id ON DELETE SET NULL`; the author link stays.
  - On account deletion, anonymise the user's comments instead of deleting them.
  - Then enable self-serve deletion with confirmation.
- **D6:** restrict `/update-user` to `name` with a length cap, and allowlist avatar hosts (the
  GitHub and Google avatar CDNs), or proxy avatars.
- **D7:** Astro 7 ships `security.csp` (hash-based; present in the installed
  `astro/dist/core/config/schemas/base.js:264`). Run it in report-only mode through a full e2e
  run, then enforce.
- **D8:** Better Auth `rateLimit.storage: "database"`.
- **D9:** a minimal owner-only hide action (or a documented SQL runbook) for moderation.
- **D10 to D12, D15, D16:** coarse limits on reactions, library and preferences; rename the dead
  rule; strip heading ids in comments; remove the unused production env vars; correct the comment.
- **Files:** `lib/server/{auth,comments,reactions,library,participation,notifications}.ts`,
  `db/schema.ts`, a new migration, `AccountDashboard.svelte`, `account/index.astro`,
  `CommentThread.svelte`, `astro.config.ts`, `vercel.json`, `privacy.astro`.
- **Acceptance:**
  - A negative e2e test for each item: anonymous DELETE, unverified reaction, oversized body,
    cross-article parent, cross-origin POST, foreign avatar host rejected, deleted user's
    replies survive.
  - The migration applies and rolls back on local Postgres.
  - CSP report-only logs zero violations across the full suite before it is enforced.
- **Verify:** e2e plus a migration up/down log. **No production migration without Dawit's explicit
  go.**

---

### R02: The technical article engine

The mission's "interactive technical education" has **no capability behind it today**:

- Articles are plain `.md`.
- There is no MDX, no figure, diagram, aside or sidenote component, and no interactive figure.
- No article contains an image or a diagram.
- The article's right column holds only "Number 03 of 3" and a link list.

This round is where Josh Comeau's and Stripe's strengths actually apply: explanation you can
manipulate, set in this site's own one-ink editorial system rather than theirs.

#### WS-5 Performance policy first (P0 within R02)

- **Change:**
  - Amend ADR 0010 and rewrite `PERFORMANCE_BUDGETS.md` to the route-class policy in Phase C.
  - Add per-route JS budgets (measured per page, not summed across chunks).
  - Add a per-figure budget charged only to articles that use the figure.
  - Run a local Lighthouse CI on the article, home and writing routes, with a median of 3 recorded
    alongside the load average.
- **Acceptance:** a figure that blocks first paint or exceeds its TBT budget fails the build. Prove
  it by making one fail.

#### WS-6 MDX and the component kit (P0)

- **Change:**
  - `@astrojs/mdx` (new dependency, flag it); `.md` keeps working.
  - `Figure`: numbered, with captions, and in the same family as "Exhibit".
  - `Aside`.
  - `Sidenote`: uses the empty right column at 1200 px and up, inline below that.
  - `Diagram`: authored SVG on tokens, both themes, `role="img"` plus a text equivalent.
  - Code exhibits gain a filename, line highlights, a diff mode and annotations through Shiki
    transformers (`@shikijs/transformers`, new dependency).
  - An `Interactive` wrapper: a Svelte island, `client:visible`, an SSR static fallback carrying the
    same information, reduced-motion aware, keyboard operable.
- **Files:** `astro.config.ts`, `content.config.ts`, `components/article/*` (new),
  `styles/article.css`, `styles/prose.css`, `writing/[...slug].astro`.
- **Acceptance:** one existing article (suggested: the contrast-gate piece, whose ratios are already
  quoted values) carries at least one figure, one sidenote, one diagram and one interactive figure
  (for example a contrast-ratio playground). With JavaScript off, it reads in full and the figure
  shows its static state. Lighthouse mobile is at least 95. axe reports 0. The figure is operable
  by keyboard alone.

#### WS-7 Reading-path fixes (P1)

- **Change:**
  - Phone and tablet fold: on 768 px and below, the first paragraph should start within the first
    screen. That means capping the cover object's height and putting the contents box behind a
    `<details>`.
  - A server-rendered no-JS state for "Join in" (B5).
  - Callout anchors at tablet width (B3).
  - Heading anchors rendered from the `headings` array, as `gotchas.md` suggests.
  - Fewer render-blocking stylesheets on the article.
- **Acceptance:**
  - On all three articles, the first body paragraph starts inside the first screen at 390 px and at
    768 px. Measured today: 1.29 to 1.42 screens down at 390, 1.08 to 1.20 at 768.
  - With JS off, no "Checking…" text remains.
  - Each heading has a copyable anchor with a 24 px minimum target.

#### WS-8 A long-article fixture, test-only (P1)

- **Change:** a fixture article that exists only in test builds and is never published (no
  placeholder content on the site). It exercises tables, footnotes, 30 headings, long code and
  every R02 component, so the long-article states that APEX styled but never exercised are tested.
- **Acceptance:** the visual and axe suites cover it at 390, 768 and 1440 in both themes.

---

### R03: Discovery and subscription (outline)

- `/tags/` index (it currently 404s); series frontmatter with series navigation; related reading
  by tag.
- Full-text RSS via `content:encoded`, built from the same sanitised HTML.
- A decision on the old `/p/<slug>` posts (D17).
- A no-JS search fallback.
- Newsletter with double opt-in, one-click unsubscribe (`List-Unsubscribe`) and no tracking pixels.
  Depends on the WS-4 mail decision.
- Moderation UI if comment volume warrants it.

Acceptance criteria get written when R02 closes, from measured traffic and content volume.

---

## Classification summary

| Area                                      | Verdict                     | Main evidence                                                                              |
| ----------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| Repository hygiene                        | PASS                        | Clean tree, production = HEAD code, history intact                                         |
| Documentation reconciliation              | **FAIL**                    | Roadmap, README, PRD and the security docs contradict the code                             |
| Quality gates                             | CONDITIONAL PASS            | 7 of 8 runnable gates pass; formatting fails; e2e not run today; **no CI**                 |
| Visual identity and composition           | PASS                        | Coherent one-ink editorial system across 8 routes and both themes (Phase B)                |
| Editorial readability                     | CONDITIONAL PASS            | 58ch measure, strong type; the phone fold delays the first paragraph; no figures           |
| Navigation and information architecture   | CONDITIONAL PASS            | Clear masthead and tab bar; no tags index, no series                                       |
| Article discovery and URLs                | CONDITIONAL PASS            | Clean `/writing/<slug>/`; trailing-slash duplicates are canonicalised; RSS is excerpt-only |
| Responsive (390, 768, 1440)               | PASS                        | No horizontal overflow on any captured route                                               |
| Dark and light themes                     | PASS                        | Both coherent; contrast is gated at build                                                  |
| Animation and interaction feedback        | CONDITIONAL PASS            | Specified and tested (MOTION_SYSTEM, e2e); **not re-verified by hand in this audit**       |
| Code presentation                         | CONDITIONAL PASS            | Exhibits, both themes, wrapping on phones; no filename, highlights or annotations          |
| Technical illustrations and interactivity | **FAIL**                    | Cover objects only; no figure, diagram or interactive capability                           |
| Accessibility                             | CONDITIONAL PASS            | axe 0 on every captured route and theme; screen reader, zoom and signed-in flows untested  |
| Loading, empty and error states           | CONDITIONAL PASS            | 404 and signed-out states good; "Join in" never resolves without JS                        |
| Search                                    | CONDITIONAL PASS            | Works (palette, Ctrl K); no no-JS fallback                                                 |
| Authentication                            | CONDITIONAL PASS            | Sound model; email sign-in off in production; avatar and name unrestricted                 |
| Newsletter                                | **FAIL**                    | Absent. RSS only. A reply-email toggle is shown that cannot send                           |
| Performance (lab)                         | PASS                        | Article 100/100/100/100 mobile (2026-12-07, Dawit's PageSpeed Insights run)                |
| Performance (field, INP)                  | **FAIL**                    | Unmeasured; no RUM                                                                         |
| Security                                  | CONDITIONAL PASS            | No critical; no CSP; D4 and D6 medium                                                      |
| Database                                  | CONDITIONAL PASS            | Schema and journal consistent; reply cascade; no deletion path                             |
| Email delivery                            | **FAIL**                    | Not configured in production                                                               |
| Observability                             | **FAIL**                    | None                                                                                       |
| SEO                                       | PASS                        | Canonicals, JSON-LD, OG images, sitemap and robots consistent; minor nits                  |
| Content volume                            | **FAIL** (blocked on Dawit) | 3 articles of 560 to 704 words, all dated 5 Dec 2026                                       |

## Blockers that need Dawit

1. **Mail (D2):** verify a sending domain in Resend and set the two env vars, or approve hiding the
   reply-email promise.
2. **Error tracking account:** approve Sentry's free tier (or name an alternative).
3. **The R02 carrier article:** which article gets the first interactive figure, and whether its
   interaction is right. The content is his.
4. **Motion libraries:** the `/motion/` choice is still open. R01 WS-2 takes the lab off
   production either way.
5. **Old `/p/` posts:** port, redirect or retire.
6. **Housekeeping (destructive, so his call):** delete the 4 merged branches, drop `stash@{0}`,
   fast-forward local `main`, and merge `9803836`.
7. **New long-form writing.** The site is ready to carry far more than it has.
