# BLOG APEX R01: production hardening, trust and reliability

Date: 2026-12-08. Branch `r01/production-hardening`, cut from `9803836` (= `origin/main` `295925a`
plus R00's unmerged docs commit). Local commits only: nothing pushed, merged, deployed or migrated in
production, and no external account created.

**Verdict: CONDITIONAL PASS.** Every R01 check that can run on this machine ran and passed, after the
failures below were fixed and re-run. It is not a PASS because the acceptance criteria require
verification that needs Dawit's authorization: CI has never run on GitHub, branch protection is not
applied, migration 0003 is not on production, and Sentry, field vitals and mail are prepared but not
activated.

## Phase A: repository reconciliation

Initial state, recorded before any change:

| Item            | State                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------- |
| Branch, HEAD    | `fix/article-perf-and-session-limit` @ `9803836`, equal to its remote                                         |
| `origin/main`   | `295925a`; HEAD was `origin/main` + 1 docs commit (`9803836`), preserved by branching from it                 |
| Working tree    | Clean except untracked `docs/audit/` (R00 report, `report.json`, 83 PNGs, 24 MB)                              |
| Local `main`    | `bd82d24`, behind `origin/main`; left alone                                                                   |
| Stash           | `stash@{0}` on `feat/accounts-and-legal-pages` (a re-measured performance JSON); left alone                   |
| Merged branches | `feat/apex`, `feat/sign-in-icons`, `feat/accounts-and-legal-pages`, `round-02-design-engineering`; left alone |
| Remote          | `origin` = `dawitlabs/dawit`; `git fetch --all --prune` ran clean                                             |

The R00 report and `report.json` are committed; the 83 screenshots are not (ignored by
`docs/audit/**/*.png`, still on disk).

## What changed, by phase

### B. Documentation truth

Every row of R00's drift table is resolved:

| R00 drift                                               | Resolution                                                                           |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| README: Round 01, 15.46 kB, 44 tests                    | Rewritten; every number names its command or source                                  |
| ROADMAP: Round 01 complete, Round 02 next               | Rewritten as R00 to R03 with a status vocabulary and all 28 old rounds mapped        |
| PRD: full-text RSS verified; About blocked; Account R05 | Corrected: RSS PARTIAL (excerpts), About and Account built; the 58ch measure flagged |
| Security architecture and threat model: no server       | Rewritten for the site that exists, with each control's location and test            |
| ADR 0009: no database exists                            | Corrected; projection stores marked deferred                                         |
| `site.ts` comments: About not built, approved image     | Corrected                                                                            |
| PROGRESS: footnotes unused                              | Corrected (one is used)                                                              |
| gotchas: duplicate Lightning CSS section                | Merged                                                                               |
| About colophon: "nine gates that all have to pass"      | Reworded to what runs on every change                                                |

Also: a retrospective journal for the accounts and comments work (`ROUND_02G_ACCOUNTS.md`), ADR 0010
amended (no library without a measured need and a per-route budget), ADRs 0013 (deletion) and 0014
(CSP), `.env.example` listing exactly the keys the code reads, five runbooks, and the privacy page
updated for self-serve deletion, moderation records, rate-limit counts and the absence of mail. A
stale token comment (68ch) was corrected; the 58ch measure itself is a question for Dawit.

### C. Quality gates and CI

- Formatting: R00's 7 files fixed; Drizzle's generated meta and the audit JSON excluded from the
  formatter (they are rewritten by tools).
- `.github/workflows/ci.yml`: four jobs (static gates and production build; database migrations and
  integration; browser suite; dependency security), SHA-pinned actions, `contents: read`, Postgres 19
  service containers, deterministic CI-only credentials. Not yet run on GitHub.
- New gates: `check:output` (labs, browser Sentry, replay), `check:csp`, `check:routes`,
  `test:db`, `db:roundtrip`. A missing database fails with a message in all of them.
- Labs: `/studio/` and `/motion/` moved to `src/labs/`, routed only for `astro dev` or `BLOG_LABS=1`.
  The first gate run caught `public/studio/` assets still shipping; they moved too.
- The browser suite now runs on its own database (`blog_e2e_test`), recreated from the migrations on
  every server start, never the development one.

### D. Observability

Structured, redacted logs with per-request ids; a provider-independent error boundary with a lazily
loaded, server-only Sentry adapter (every data-collection category off); `/api/health` with a 2.5 s
database bound; field Web Vitals as daily histograms, off by default. Details:
`docs/runbooks/observability.md`. Sentry's free tier was read from sentry.io/pricing on 2026-12-08
(5,000 errors a month, one user, 30-day lookback; overage behaviour on that plan not stated).

### E. Security

| R00 | Fix                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| D4  | Tombstones; `author_id SET NULL` with CHECK `comment_author_present`; `parent_id RESTRICT` (migration 0003, ADR 0013)                      |
| D5  | Self-serve deletion: typed confirmation, sign-in within 30 minutes, one transaction, cookies cleared                                       |
| D6  | Avatars limited to two exact HTTPS hosts at write, at comment render and in the header; names normalised and capped; `/update-user` closed |
| D7  | Hash-based CSP from Astro, inline blocks hashed from exact strings, `frame-ancestors` header (ADR 0014)                                    |
| D8  | Better Auth rate limits stored in Postgres (atomic conditional increment)                                                                  |
| D9  | Owner-only hide and restore with an audit table                                                                                            |
| D10 | Atomic one-statement quotas on comments, reactions, library, preferences, moderation, deletion and vitals                                  |
| D11 | `/forget-password` rule replaced by `/request-password-reset`; `/send-verification-email` limited                                          |
| D12 | Comment heading ids stripped after rendering                                                                                               |
| D16 | CSRF comment corrected; a middleware origin check added in front of Astro's form-only `checkOrigin`                                        |

Plus: 32 KB body caps enforced on bytes read, strict schemas on every route, and every write
re-reading the account so a deleted account's cached session cannot write.

### F. Email

Mail capability is computed and validated once (`disabled`, `misconfigured`, `configured`); sends
return `accepted`, `rejected` or `failed`, and delivery is never claimed. The reply-email setting and
the "hear by email" promise render only when mail is configured. Replays no longer notify twice.
Email and password sign-in is closed unless `EMAIL_PASSWORD_SIGN_IN=on`, which waits for a full
lifecycle check (`docs/runbooks/account-mail.md`). No real email was sent.

### G. Performance policy

Route classes with per-page guards measured from what each page references (blocking CSS, eager JS,
deferred island JS, document). ADR 0010 amended. No lab timing was recorded: the load average was 4 to
9 throughout from other work, and a locally re-measured LCP came out at 580 ms against the 184 ms
committed from a quiet run, so that file was restored rather than committed.

## Verification

Commands as run, exit codes as read from `$?`, on 2026-12-08.

| Gate                                  | Command                                                                               | Exit | Result                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------- |
| Lint                                  | `pnpm lint`                                                                           | 0    | oxlint, no findings                                                                             |
| Formatting                            | `pnpm fmt:check`                                                                      | 0    | R00's 7 failures fixed                                                                          |
| Types                                 | `pnpm typecheck`                                                                      | 0    | tsc, astro check, svelte-check: 0 errors, 0 warnings                                            |
| Unit and property                     | `pnpm test`                                                                           | 0    | 187 passed (98 design tokens, 89 web), 0 skipped                                                |
| Database integration                  | `TEST_DATABASE_URL=… pnpm --filter @blog/web test:db`                                 | 0    | 20 passed, 0 skipped                                                                            |
| Migration round trip                  | `MIGRATION_TEST_DATABASE_URL=… pnpm --filter @blog/web db:roundtrip`                  | 0    | 6 of 6 steps                                                                                    |
| Schema and migrations agree           | `drizzle-kit check`                                                                   | 0    | "Everything's fine"                                                                             |
| Dependency boundaries                 | `pnpm deps:validate`                                                                  | 0    | 115 modules, 193 dependencies, no violations                                                    |
| Dead code                             | `pnpm knip`                                                                           | 0    | clean, after removing 8 unused exports it found                                                 |
| Production build                      | `pnpm build`                                                                          | 0    | Vercel adapter; two expected CSP warnings (Shiki attributes)                                    |
| Labs, browser Sentry, replay excluded | `pnpm check:output`                                                                   | 0    | clean                                                                                           |
| CSP covers every inline block         | `pnpm check:csp`                                                                      | 0    | 20 pages                                                                                        |
| Route budgets                         | `pnpm check:routes`                                                                   | 0    | 20 routes within budget                                                                         |
| Size guards                           | `pnpm size`                                                                           | 0    | JS 53.2/100 kB, article CSS 14.44/30, home doc 8.72/11, article doc 11.74/12 (98%)              |
| Browser suite, full                   | `pnpm exec playwright test`                                                           | 1    | Run 1: 160 passed, 31 failed, 31 skipped. Run 2 (after fixes): 204 passed, 1 failed, 45 skipped |
| Browser suite, affected specs         | `pnpm exec playwright test` hardening, participation, library, accessibility, reading | 0    | 127 passed, 0 failed, 27 skipped, on a fresh build after the last fix                           |

Skips are all declared in the specs with a reason, and none hides a blocked test: desktop-only
checks (search keyboard, the contents rail, visual evidence, performance measurement, R01's
viewport-independent API checks, the 768 px pass) skip in the phone project, and phone-only checks
(press feedback, the tab bar search) skip on desktop.

Not run: Lighthouse and any lab timing (machine load 4 to 9), anything on GitHub (CI has not run
there), any production check of R01 (not deployed), screen readers, 200 and 400% zoom.

axe: 0 violations on every audited page (6 routes x 2 themes in both projects, 7 routes x 2 themes at
768 px), with the CSP enforced while auditing.

### Gates made to fail (negative controls)

| Gate               | How it was broken                                     | Result                        |
| ------------------ | ----------------------------------------------------- | ----------------------------- |
| `check:output`     | `BLOG_LABS=1` build                                   | exit 1, 24 problems           |
| `check:csp`        | inline `<script>` added to a built article            | exit 1                        |
| `check:routes`     | 60 kB blocking stylesheet linked from a built article | exit 1                        |
| `test:db`          | run with no `TEST_DATABASE_URL`                       | exit 1 with the reason        |
| `test:db`          | `deleteAccount` tombstone step pointed at nobody      | exit 1, 2 tests fail          |
| unit               | heading-id strip removed                              | exit 1, 1 test fails          |
| unit               | origin check made to ignore `Origin`                  | exit 1, 3 tests fail          |
| `db:roundtrip`     | the rollback after an account deletion                | refused, as designed          |
| CSP in the browser | injected inline script and a foreign image            | both blocked, violations seen |

Every mutation was made on a copy-restored file and reverted; `git diff` confirmed each restore.

### What the first full browser run found

The first run (160 passed, 31 failed, 31 skipped) failed for four reasons, all fixed and re-run:

1. **axe could not run under the new CSP** (24 failures): the helper injected axe as an inline
   `<script>`, which the policy correctly blocked. It now evaluates through the DevTools protocol.
2. **A replayed comment returned 200** (2): I had changed the existing idempotency contract (a retry
   gets the original 201). Reverted.
3. **An anonymous preference post was redirected to the wrong place** (2): the mail check ran before
   the sign-in check. Reordered.
4. **A malformed slug now gets 400, not 404** (2): intended (validated at the boundary, as comments
   already were); the spec now asserts both cases. The deletion spec (1) never ran because the test
   cleanup tried to hard-delete a comment protected by a moderation record, the RESTRICT working as
   designed; the cleanup now tombstones like the product.

The second run found one more, through the CSP guard: the **header account control rendered the
signed-in reader's own avatar unfiltered** from the session. The policy blocked the request, but the
filter now runs on that path too (`auth-client.ts`).

## Production environment variables nothing reads (D15)

From `vercel env ls production`, names only, 2026-12-08. Production holds 32 names. The code reads
14 through Astro's env schema plus Vercel's own `VERCEL_ENV` and `VERCEL_GIT_COMMIT_SHA`; production
sets 8 of the 14 (mail, Sentry, moderation, vitals and the sign-in flag are unset). The other 24 are
read by nothing; most were injected by the Neon integration:

`AWS_ACCESS_KEY_ID`, `AWS_REGION`, `AWS_SECRET_ACCESS_KEY`, `DATABASE_URL_UNPOOLED`,
`NEON_AI_GATEWAY_BASE_URL`, `NEON_AI_GATEWAY_TOKEN`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`,
`NEON_DATA_API_URL`, `NEON_PROJECT_ID`, `PGDATABASE`, `PGHOST`, `PGHOST_UNPOOLED`, `PGPASSWORD`,
`PGUSER`, `POSTGRES_DATABASE`, `POSTGRES_HOST`, `POSTGRES_PASSWORD`, `POSTGRES_PRISMA_URL`,
`POSTGRES_URL`, `POSTGRES_URL_NON_POOLING`, `POSTGRES_URL_NO_SSL`, `POSTGRES_USER`, `VITE_NEON_AUTH_URL`.

Proposal: remove them in Vercel after checking whether the Neon integration re-injects them or needs
them to stay linked. `DATABASE_URL_UNPOOLED` is worth keeping if migrations are ever run from CI.
Nothing was removed.

## New dependencies (flagged)

| Package                | Why                                                                                              | Built-in alternative considered                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `@sentry/node` 11.24.0 | Server-side error tracking, the official SDK; imported only when `SENTRY_DSN` is set             | Hand-writing Sentry's envelope protocol: rejected, it is the SDK's job        |
| `web-vitals` 6.2.3     | LCP, INP and CLS measured the way Google defines them; bundled first-party, shipped only when on | `PerformanceObserver` by hand: INP's definition is subtle enough to get wrong |

The four `@iconify-json/*` and `unplugin-icons` ranges moved into the catalog at their resolved
versions (R00 finding), with no version change.

## Remaining risks

| Risk                                                                      | Severity      | Note                                                         |
| ------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------ |
| CI has never run on GitHub; a runner difference may fail the first run    | medium        | Every job's commands pass locally                            |
| No error tracking or uptime monitoring in production until activated      | medium        | Logs are structured and redacted meanwhile                   |
| Email and password accounts in production, if any, lose sign-in on deploy | low to medium | Read-only count in the activation checklist before deploying |
| A deleted reader's other devices look signed in for up to 5 minutes       | low           | Cannot write; private lists are already empty                |
| `style-src-attr 'unsafe-inline'` for Shiki                                | low           | Attributes only; no script                                   |
| The 0003 rollback refuses after the first deletion                        | low           | By design; fix forward                                       |
| Lookalike Unicode in names                                                | low           | Deliberate, to keep real names in every script               |
| No bot defence beyond rate limits                                         | low           | Deferred until abuse is seen                                 |
| Commits are grouped by concern, not each independently buildable          | low           | The branch head is what was verified                         |

## R02 prerequisites

1. R01 merged, migration 0003 applied, CI green on GitHub and required on `main`.
2. Dawit picks the carrier article for the first interactive figure.
3. The CSP stays as is: a figure is a bundled module (hashed by Astro) and needs no `unsafe-eval`.
4. `check:routes` gains a per-figure budget charged only to articles that use the figure.
5. Optional but useful: field vitals switched on, so R02's effect on INP is measured, not assumed.

## Commits

Local only, on `r01/production-hardening`:

| Commit    | Subject                                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------------------------- |
| `9734fde` | docs(audit): keep the R00 audit and its machine-readable evidence                                                          |
| `d84ad31` | style: format the files the gate failed on, and stop formatting generated drizzle meta                                     |
| `6add4ed` | build(web): keep the design labs out of production builds, and prove it on every build                                     |
| `7c0d08a` | build(deps): add server-only Sentry and web-vitals, pin the icon packages in the catalog                                   |
| `e379787` | feat(db): an account can be deleted without taking anyone else's replies                                                   |
| `c6d6ae1` | feat(observability): redacted structured logs, a server-only error boundary, a health check and field vitals behind a flag |
| `d2b9bf9` | feat(security): deletion, moderation, shared atomic limits and honest mail on the server                                   |
| `e8bbb6f` | feat(web): delete your account, see removed comments as removed, and no email promised without mail                        |
| `c2a040f` | feat(web): a hash-based Content Security Policy on every page, and a gate that proves it covers them                       |
| `90863ce` | test(e2e): every spec fails on a CSP violation, R01's negative tests, tablet width, and an isolated database               |
| `969ede5` | ci: run every gate on GitHub Actions, and budget each route by what it loads                                               |

This journal and the documentation reconciliation are the commit after the last one listed.
