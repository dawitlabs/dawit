# Round 02G (retrospective): accounts, comments and legal pages

Written 2026-12-08 in R01, from git history, because the work shipped without a journal (R00 Phase A).
Everything here is reconstructed from commits and the code they left; nothing is recalled. Where a
fact cannot be established from the repository it says so.

## What shipped, and when

| Date       | Commits                                    | What                                                                                                                |
| ---------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| 2026-12-06 | `7d1f79d`, `cae2d2d`                       | Better Auth, Neon Postgres through Drizzle, comments, reactions; four gotchas recorded                              |
| 2026-12-07 | `22441b3`, `6539db1`                       | Mail failures logged; the mail sender stated rather than derived from the site URL                                  |
| 2026-12-07 | `0dd4145`                                  | Privacy notice and terms                                                                                            |
| 2026-12-07 | `492bd75`, `aeafc6e`, `0ebfb21`            | The three participation commits reverted on the feature branch                                                      |
| 2026-12-07 | `793ebda`, `7fb10d8`, `05d2c57`            | Saved articles, reading history, reply preference; account control in the nav; account page features                |
| 2026-12-07 | `4d864a5`, `efbe96d`                       | Privacy notice extended to what an account stores; e2e for the library gates and comment visibility                 |
| 2026-12-07 | `7aea820`                                  | Build output collected where Vercel looks for it                                                                    |
| 2026-12-07 | `4c2aef6`, `ec43b81`, `1fa1713`, `bd82d24` | The reverted commits reapplied, and the branch merged                                                               |
| 2026-12-07 | `f047db4` to `a0bfe39`                     | Sign-in page with provider marks; `sameSite: lax` fix for the OAuth callback; phone tab bar; account screen rebuilt |

Why the three commits were reverted and reapplied on the same day is not recorded in the messages.
The reapplied versions carry the same subjects; the reason is unknown.

## Decisions it made (from the code)

- **Postgres through `pg` and Drizzle, not the Neon serverless driver**, so the same driver runs
  against local Postgres and Neon (`pnpm-workspace.yaml` comment). Pool of 4 with `attachDatabasePool`.
- **Reading is never gated.** Articles stay prerendered; participation is islands plus API routes.
- **Read the thread with an account, see its size without one.** Signed-out readers get a count only,
  and the bodies are not fetched, so View Source cannot read them (`api/comments.ts`).
- **Comments sanitized on write**, with `h1` to `h3` excluded so a comment cannot compete with the
  article's outline.
- **A confirmed address to speak in public; not to keep a private bookmark** (`authorizeWrite`).
- **Idempotency keys on comments**, a unique index on reactions, saved and read rows.
- **`SameSite=Lax`, not `Strict`.** Strict withheld the cookie on the OAuth callback and every social
  sign-in failed with `state_mismatch` (`f781fa2`).
- **Email and password built but not advertised without mail.** Production has never had mail, so it
  was never offered there; the route itself stayed open until R01 put it behind a flag.

## What it left for R01 (all from R00)

| R00 | Gap                                                          | Closed in R01 by                                           |
| --- | ------------------------------------------------------------ | ---------------------------------------------------------- |
| D2  | A reply-email setting and promise with no mail behind them   | Both rendered only when mail is configured                 |
| D4  | Deleting a user cascaded to other readers' replies           | Tombstones, `SET NULL` plus a CHECK, `RESTRICT` on parents |
| D5  | No account deletion                                          | Self-serve, transactional deletion                         |
| D6  | Free-form avatar URL and name                                | Host allowlist and name normalisation at write and render  |
| D8  | Auth rate limits per instance                                | Stored in Postgres                                         |
| D9  | Moderation promised, not built                               | Owner-only hide and restore with an audit trail            |
| D10 | Unlimited reactions and library writes; a racy comment limit | Atomic quotas on every write                               |
| D11 | A rate-limit rule for a route that does not exist            | `/request-password-reset`                                  |
| D12 | Comment heading ids could take over article anchors          | Ids stripped                                               |
| D16 | A comment naming the wrong CSRF mechanism                    | Corrected                                                  |

## Measurements

None were recorded for this work at the time. R00's are the first: 0 axe violations across 8 routes
in both themes, and about 34 kB of a reading page's 44 kB of JavaScript drawing the account control
(production, 2026-12-08).
