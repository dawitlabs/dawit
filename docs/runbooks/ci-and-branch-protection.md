# CI and branch protection

`.github/workflows/ci.yml`, added in R01 (2026-12-08). **It has not run on GitHub yet:** the branch
has not been pushed. Branch protection is **not** configured; the settings below are prepared, not
applied.

## Jobs

| Job (check name)                               | What it runs                                                                                                                                                                    |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Static gates and production build`            | lint, formatting, typecheck, unit tests, dependency boundaries, dead code, production build, `check:output` (labs, browser Sentry, replay), `check:csp`, `size`, `check:routes` |
| `Database migrations and integration tests`    | `drizzle-kit check`, `db:roundtrip` (up, down, up, refusal), `test:db` against a Postgres 19 service container                                                                  |
| `Browser, accessibility and integration suite` | the Playwright suite (both themes, 390, 768 and 1440 px, axe, every spec failing on any CSP violation) against a Postgres service container                                     |
| `Dependency security`                          | `pnpm audit --prod --audit-level high`; on pull requests, GitHub's dependency review                                                                                            |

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
