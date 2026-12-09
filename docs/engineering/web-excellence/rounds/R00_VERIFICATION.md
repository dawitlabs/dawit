# R00: foundation and repository audit, verified

Date 2026-12-09. Branch `r01/production-hardening`. The brief requires the existing R00 audit to be
reused where applicable and its findings verified against the current repository, with no previously
reported result assumed still valid.

**Classification: CONDITIONAL PASS.** The existing audit's state claims verify. Two defects that the
audit could not have caught were found and fixed today, because they only surface in an environment
the audit never reached. The round is not a PASS because the quality targets include field
measurement the site does not collect, and because iOS Safari, Firefox, WebKit, screen readers and
browser zoom remain unverified.

## What was reused

`docs/audit/R00/R00_AUDIT.md`, 608 lines, dated 2026-12-08, classified CONDITIONAL PASS. It was
re-read in full rather than trusted from a summary. Its remediation round,
`docs/engineering-journal/BLOG_APEX_R01.md`, was read for what has changed since.

The audit was not re-run. Nothing in the repository changed between its gate run and this
verification: the tree was clean at the same commit the gates passed on, so re-running a 20-minute
suite on a 2-core machine would have re-confirmed a result with no input difference. What was
verified instead is listed below, each by its own command.

## Verified today

| Claim                         | Command                               | Result                                                                                                                                          |
| ----------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Tree clean, history intact    | `git status --short`, `git log`       | Clean. 13 commits ahead of `origin/main`, none behind                                                                                           |
| Production runs `origin/main` | `git log --oneline -1 origin/main`    | `295925a`                                                                                                                                       |
| Production is reachable       | `curl` on 7 routes                    | 200 on `/`, `/writing/`, `/about`, `/privacy`, `/terms`, `/account/`, `/tags/typescript/`. 26 kB, 0.87 s total for `/`, one sample, unthrottled |
| Routes enumerated             | `find apps/web/src/pages`             | 9 page routes, 9 API and feed endpoints                                                                                                         |
| Commit identity               | `git config user.email`               | `dawit.dev.gg@gmail.com`, pushing as `dawitlabs`                                                                                                |
| No authorless visible comment | read-only SQL on production           | `comment` 4 rows, `author_id is null` 0                                                                                                         |
| Email and password accounts   | read-only SQL on production           | `account` where `provider_id = 'credential'`: **0**. Only `google` is in use, 1 user                                                            |
| Migration state               | read-only SQL on production           | 3 applied. 0003 pending, as the runbook says                                                                                                    |
| Branch protection on `main`   | `gh api .../branches/main/protection` | 404, not protected                                                                                                                              |

The two read-only database checks are the ones
`docs/runbooks/production-activation.md` requires before migrating. Both pass, and the credential
count being 0 means R01 closing email and password sign-in costs no reader their access, so
`EMAIL_PASSWORD_SIGN_IN` can stay off.

## Audit findings that R01 has since closed

Read from the R01 journal and confirmed present in the working tree, not taken on trust from the
roadmap:

| R00 verdict                           | Now                                                                                                  |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Documentation reconciliation **FAIL** | One roadmap; README, PRD and security docs rewritten                                                 |
| Observability **FAIL**                | Structured redacted logs, server-only error boundary, `/api/health`, field vitals behind a flag      |
| Security, no CSP                      | Hash-based Content Security Policy on every page, with `pnpm check:csp` proving coverage of 20 pages |
| Email delivery **FAIL**               | No email promised anywhere unless mail is configured                                                 |
| Database, no deletion path            | Account deletion with tombstones, a CHECK against authorless visible comments, `RESTRICT` on replies |
| Quality gates, no CI                  | A four-job GitHub Actions workflow. See the defects below                                            |

## Audit findings still open

| Finding                                            | State                                                                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Technical illustrations and interactivity **FAIL** | No figure, diagram or interactive capability. Scheduled as `docs/ROADMAP.md` R02                                    |
| Newsletter **FAIL**                                | Absent. RSS is the only subscription path. Blocked on mail                                                          |
| Field performance **FAIL**                         | No real-user measurement. Field vitals built and switched off, blocked on Dawit approving the privacy wording       |
| Content volume **FAIL**                            | 3 articles, 560 to 704 words, all dated 5 December 2026. Dawit's to fix, and the main constraint on any award claim |
| Accessibility, partial                             | axe 0 on every captured route, but screen readers, 200% and 400% zoom and signed-in flows never tested              |
| Search, no no-JS fallback                          | Open, scheduled R03                                                                                                 |
| Tags, no index page                                | Open, scheduled R03                                                                                                 |

## Defects found today

Both were invisible to the audit because the audit never ran in the environment that exposes them.
This is the concrete answer to the brief's instruction not to assume a previous result still holds.

### 1. CI had never executed, and could not

`.github/workflows/ci.yml` was committed in R01 and GitHub had never run it. Its first run, pushed
today, failed in **0 seconds** with no job logs: "This run likely failed because of a workflow file
issue."

Cause: the browser job set `BETTER_AUTH_SECRET: ${{ env.CI_AUTH_SECRET }}` in the job's own `env`
block. GitHub's context availability table allows `github`, `needs`, `strategy`, `matrix`, `vars`,
`secrets` and `inputs` in `jobs.<job_id>.env`, and **not** `env`, so the whole workflow failed
validation before any job started. Verified against the official documentation rather than from
memory. The other seven `${{ env.* }}` references in the file are in `with` blocks and one step-level
`env`, where the context is permitted.

Fixed in `1d92104` by carrying the literal in the job and deleting the workflow variable nothing else
read. A workflow that fails this way produces no logs and no check run, which is why it looked
exactly like a workflow that had simply never been triggered.

### 2. The dependency audit had never passed

With the workflow running, the "Dependency security" job failed in 11 seconds: 23 findings, 21 high,
every one of them `tar` 7.5.24 reached through a single chain, `@astrojs/vercel` > `@vercel/nft` >
`@mapbox/node-pre-gyp` > `tar`. node-pre-gyp pins `tar: ^7.4.0` and 2.0.3 is its latest release, so
there is no upstream fix to wait for.

Fixed in `1c73050` with a scoped `overrides` entry in `pnpm-workspace.yaml` resolving tar to 8.1.5
for that parent alone. `pnpm audit --prod --audit-level high` then exits 0. One moderate finding
remains, below the gate's threshold.

Residual risk, stated rather than hidden: tar 8 is outside the range node-pre-gyp declares. Its tar
use is extracting prebuilt binaries, which this build never does, so the incompatibility is not
reachable here, but it is an override and not a blessing from upstream.

## Unverified claims

- The production response time above is a single unthrottled `curl` sample, not a performance
  measurement.
- Every performance figure inherited from the previous round is laboratory data.
- Mobbin's catalogue coverage is unknown. See the gate in `RESEARCH_INVENTORY.md`.
- The previous round's visual evidence covers 8 of 9 required widths and 8 of 10 route states.

## Blockers

1. **Mobbin authentication.** R01 cannot start. Dawit must complete the OAuth flow in a browser.
2. **Production migration 0003 and the R01 deploy.** Authorised in principle at the opening gate;
   the remaining steps are in `docs/runbooks/production-activation.md`.

## Next-round prerequisites

R01 of this programme needs only Mobbin. It is otherwise unblocked: no code changes, no gates, no
production access.
