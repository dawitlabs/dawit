# Production activation checklist, R01

Nothing below has been done. Each step is outward-facing or touches production, so each needs
Dawit's explicit go-ahead at the time. Order matters where it says so.

## 1. Before merging

- [x] Push `r01/production-hardening` and open a pull request against `main`. Done 2026-12-09,
      `dawitlabs/dawit#1`.
- [ ] CI runs green on the pull request. Its first two runs each exposed a real defect, both fixed;
      what they were is in `ci-and-branch-protection.md`, "What the first run found".
- [x] Vercel builds a preview for the branch. Every preview is behind Vercel Authentication, so use
      `vercel curl <url>` rather than `curl`, which otherwise answers 302.
  - [x] `<preview>/studio/round-02c/` and `/motion/` are both 404.
  - [x] `<preview>/api/health` is 200 `{"status":"ok","checks":{"database":"ok"}}`. Note **why**: the
        preview environment's `DATABASE_URL` is production's, which is its own problem
        (`docs/gotchas.md`, "Preview deployments share the production database").
  - [ ] An article reads in full with JavaScript off.
  - [ ] DevTools console on an article, the home page and `/account/` signed **out**, in both themes,
        shows no Content-Security-Policy error.
  - [ ] The theme switch works and a stored theme applies before first paint (reload in dark).
  - [ ] ~~`/account/` signed in~~. **Not possible on a preview.** The preview environment has no auth
        or OAuth variables, so every auth route answers 503 `Accounts are not configured`. The
        signed-in path can only be checked on production, after the deploy, which section 3 does.

## 2. Production database (order: migrate, then deploy)

The R01 code needs migration 0003's tables (Better Auth's limiter reads `rate_limit` on every auth
request). The current production code runs unchanged on the migrated schema. So:

- [ ] Read-only check: `select count(*) from comment where author_id is null;` returns 0.
- [ ] Read-only check: how many accounts use email and password. R01 closes the email and password
      routes unless `EMAIL_PASSWORD_SIGN_IN=on`. Production never had mail, so such accounts could
      never confirm, but they could sign in to keep a library:
      `select count(*) from account where provider_id = 'credential';`
      If it is not 0, decide before deploying: set the flag on, or tell those readers.
- [ ] Neon restore point: a branch from production named `pre-0003-2026-12-xx`.
- [ ] Apply 0003 (`docs/runbooks/data-migrations.md`, "Applying it to production").
- [ ] Verify the constraint exists and nothing else changed (row counts before and after).

## 3. Deploy

- [ ] Merge to `main` (Vercel's git integration deploys it).
- [ ] On production: `GET https://dawit.dev/api/health` is 200 `{"status":"ok","checks":{"database":"ok"}}`.
- [ ] Sign in with GitHub and with Google; comment; reply from a second account; delete the test
      comment. No console CSP error at any step.
- [ ] Check function logs for `mail.misconfigured` (expected only if mail variables are partly set).

## 4. Optional activations (each independent)

| Activation         | Needs                                                                                  | Runbook                                      |
| ------------------ | -------------------------------------------------------------------------------------- | -------------------------------------------- |
| Moderation         | Set `MODERATOR_USER_IDS` to your own user id (read it from `user` where your email is) | `observability.md`, "A reader reports abuse" |
| Error tracking     | Sentry Developer project, `SENTRY_DSN`; confirm overage behaviour first                | `observability.md`, "Error tracking"         |
| Uptime monitor     | Any monitor on `/api/health`, 5-minute interval                                        | `observability.md`, "Health check"           |
| Field vitals       | Approve the privacy wording, add it to `/privacy/`, `PUBLIC_WEB_VITALS=on`, redeploy   | `observability.md`, "Field Core Web Vitals"  |
| Mail               | Verify a Resend domain, set `RESEND_API_KEY` and `MAIL_FROM_ADDRESS`                   | `account-mail.md`                            |
| Email and password | Mail first, then the lifecycle check, then `EMAIL_PASSWORD_SIGN_IN=on`                 | `account-mail.md`                            |
| Branch protection  | After one green CI run                                                                 | `ci-and-branch-protection.md`                |

## 5. Clean-up proposals (not done)

- [ ] Remove the 24 production environment variables nothing reads (list in the R01 journal). The
      Neon integration injected most of them; removing them in Vercel may be undone by the integration
      or may unlink it, so check the integration's settings first.
- [ ] Delete the merged branches `feat/apex`, `feat/sign-in-icons`, `feat/accounts-and-legal-pages`,
      `round-02-design-engineering`; drop `stash@{0}`; fast-forward local `main`.
