# CI and branch protection

`.github/workflows/ci.yml`, added in R01 (2026-12-08), first executed 2026-12-09 on
`dawitlabs/dawit#1`. Branch protection is **not** configured; the settings below are prepared, not
applied.

## Jobs

| Job (check name)                               | What it runs                                                                                                                                                                    |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Static gates and production build`            | lint, formatting, typecheck, unit tests, dependency boundaries, dead code, production build, `check:output` (labs, browser Sentry, replay), `check:csp`, `size`, `check:routes` |
| `Database migrations and integration tests`    | `drizzle-kit check`, `db:roundtrip` (up, down, up, refusal), `test:db` against a Postgres 19 service container                                                                  |
| `Browser, accessibility and integration suite` | the Playwright suite (both themes, 390, 768 and 1440 px, axe, every spec failing on any CSP violation) against a Postgres service container                                     |
| `Dependency security`                          | `pnpm audit --prod --audit-level high`                                                                                                                                          |

Properties:

- Workflow token is `contents: read`. No secret from the repository or Vercel is used.
- Every action is pinned to a full commit SHA with its tag in a comment (versions read from each
  action's latest release on 2026-12-08).
- Node 26.13.1, pnpm 10.26.0 (from `packageManager`), Bun 1.4.4 (design-token build), matching
  `mise.toml`.
- Postgres credentials and `BETTER_AUTH_SECRET` are deterministic CI-only values, valid only inside
  each job's throwaway service container.
- A missing database fails the database and browser jobs with a message; nothing is skipped silently.

Cost: GitHub Actions on standard runners is free for public repositories (GitHub's billing
documentation; confirm on the repository's Billing page before relying on it). `dawitlabs/dawit` is
public as of R00.

## Gates proven to fail

Each was broken on purpose before being trusted (R01 journal has the commands and exit codes):
`check:output` (labs build), `check:csp` (an injected inline script), `check:routes` (a 60 kB
blocking stylesheet), `fmt:check` (R00's seven files), the database suite with no database, unit tests
(heading ids kept, origin check removed) and the database suite (tombstone step skipped).

## What the first run found, 2026-12-09

The workflow had never executed on GitHub, so neither defect below could have been found by running
the same gates locally, and both looked exactly like a healthy configuration.

1. **The first run failed in 0 seconds with no job logs**, reported only as "This run likely failed
   because of a workflow file issue". `jobs.<job_id>.env` accepts `github`, `needs`, `strategy`,
   `matrix`, `vars`, `secrets` and `inputs`, and **not** `env`, so the browser job's
   `BETTER_AUTH_SECRET: ${{ env.CI_AUTH_SECRET }}` failed validation before any job started. A
   workflow that fails this way produces no check run at all, which is indistinguishable from one
   that was never triggered. Fixed in `1d92104`: the job carries the literal, and the workflow
   variable that nothing else read is gone. The remaining `${{ env.* }}` references are in `with`
   blocks and one step-level `env`, where the context is allowed.

2. **The dependency audit had never passed.** 23 findings, 21 of them high, every one `tar` 7.5.24
   through a single chain: `@astrojs/vercel` > `@vercel/nft` > `@mapbox/node-pre-gyp` > `tar`.
   node-pre-gyp pins `tar: ^7.4.0` and 2.0.3 is its latest release, so there was no upstream fix to
   wait for. Fixed in `1c73050` with a scoped `overrides` entry in `pnpm-workspace.yaml` resolving
   tar to 8.1.5 under that parent alone. Remove it once node-pre-gyp depends on tar 8.

3. **GitHub's dependency review step was dropped**, Dawit's decision on 2026-12-09.
   `actions/dependency-review-action` returned Forbidden, and both
   `repos/dawitlabs/dawit/dependency-graph/compare/...` and `.../dependency-graph/sbom` return 404,
   so the repository's dependency graph is switched off despite the repository being public.
   Enabling it is a repository setting that also raises Dependabot alerts, so it was not switched on
   unasked. `pnpm audit --prod --audit-level high` stays the gate, and it is what caught the tar
   advisories. What is lost is per-pull-request visibility of newly introduced dependencies and
   licence checks. To restore it: enable Dependency graph under Settings, Code security, then re-add
   the step.

## Branch protection to apply (needs Dawit)

After the workflow has run green once on a pull request, so the check names exist:

```bash
gh api -X PUT repos/dawitlabs/dawit/branches/main/protection \
  --input - <<'JSON'
{
  "required_status_checks": {
    "strict": true,
    "contexts": [
      "Static gates and production build",
      "Database migrations and integration tests",
      "Browser, accessibility and integration suite",
      "Dependency security"
    ]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": null,
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "required_linear_history": false
}
JSON
```

`enforce_admins: false` keeps an escape hatch for the owner during an outage; set it to `true` once
CI has proven stable. Reviews are not required because there is one author.

Vercel deploys `main` through its git integration independently of Actions. With protection on,
nothing reaches `main` without the checks, so nothing reaches production without them either.
