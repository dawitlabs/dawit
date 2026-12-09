# Data migrations, account deletion and recovery

Written for R01 (2026-12-08). **No production migration has been run.** Every step that touches
Neon needs Dawit's explicit go-ahead at the time.

## The deletion model

Decided before it was built, in R01:

| Question                                     | Decision                                                                                                                               |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| What happens to a deleted reader's comments? | They become tombstones: text cleared, author link removed, status `deleted`. The row stays                                             |
| What happens to replies other readers wrote? | Nothing. They keep their parent (the tombstone) and render under "This comment was removed."                                           |
| `comment.author_id` on user delete           | `SET NULL`, guarded by CHECK `comment_author_present`: only a `deleted` comment may have no author                                     |
| `comment.parent_id` on comment delete        | `RESTRICT`. A comment with replies can be tombstoned, never hard-deleted                                                               |
| Sessions, provider accounts                  | Deleted with the user (cascade), which signs the reader out on every device                                                            |
| Reactions, saved articles, reading history   | Deleted with the user (cascade). Reaction totals drop accordingly                                                                      |
| Verification and reset tokens                | Deleted in the same transaction; they expire within hours anyway                                                                       |
| Moderation history                           | Kept. `moderation_action.moderator_id` is `SET NULL`, `comment_id` is `RESTRICT`                                                       |
| Partial failure                              | One transaction. Any failure rolls back and the account is exactly as it was                                                           |
| A user delete that skips the tombstone step  | Cannot commit: the CHECK refuses an authorless visible comment                                                                         |
| Repeat request                               | No-op. The session is gone, so the route redirects to `/account/`                                                                      |
| Can a deleted account sign in?               | No. Its sessions and provider links are gone. Signing in again with the same GitHub or Google account creates a **new, empty** account |

Reader-facing flow: `/account/` → "Delete account" → type `delete my account` → submit. It needs a
sign-in from the last 30 minutes (`FRESH_SESSION_SECONDS`), allows 5 attempts an hour, and works with
JavaScript off. Code: `src/lib/server/account.ts`, `src/pages/api/account/delete.ts`.

Tests: `hardening.db.test.ts` (invariants, against Postgres) and `tests/e2e/hardening.spec.ts`
("account deletion", the whole flow through HTTP).

## Migration 0003: `account_deletion_and_hardening`

`apps/web/drizzle/0003_account_deletion_and_hardening.sql`:

- `comment.author_id`: drop NOT NULL; FK becomes `ON DELETE SET NULL`.
- `comment.parent_id`: FK becomes `ON DELETE RESTRICT`.
- New CHECK `comment_author_present`.
- New tables: `moderation_action`, `rate_limit` (Better Auth), `request_quota` (application limits),
  `web_vital_bucket` (field vitals, empty until activated).

Nothing is dropped and no existing row changes. Every existing comment has an author, so the new
CHECK holds on existing data. The FK swaps take a brief lock on `comment`; at this site's size that is
milliseconds.

Proven locally, repeatably: `MIGRATION_TEST_DATABASE_URL=postgresql://blog:blog@localhost:55433/blog_r01_migrate pnpm --filter @blog/web db:roundtrip`
applies 0000 to 0002, seeds a comment and another user's reply, applies 0003 over it, rolls back,
re-applies, deletes an account and proves the rollback then refuses and the reply survived. CI runs
the same script on every push.

### Applying it to production (needs Dawit's go-ahead)

1. **Order matters.** Deploy code and migrate in this order: migrate first, then deploy. The R01 code
   needs the new tables (`rate_limit` above all: Better Auth's limiter reads it on every auth request).
   The old code runs fine on the new schema: nothing it does violates the new constraints, and it
   never reads the new tables.
2. Take a restore point: create a Neon branch from production named `pre-0003-<date>`. Branches are
   copy-on-write; check the plan's branch limit first (not verified in R01).
3. Count what the change touches, read-only:
   `select count(*) from comment; select count(*) from comment where author_id is null;`
   The second must be 0.
4. Apply: `DATABASE_URL=<production unpooled URL> pnpm --filter @blog/web db:migrate`. Read the
   connection string from Vercel without echoing it; never `source` an env file.
5. Verify: `select conname from pg_constraint where conname = 'comment_author_present';` returns one
   row, and `/api/health` on the new deployment is 200.

### Rolling it back

`apps/web/drizzle/rollback/0003_account_deletion_and_hardening.down.sql`, by hand, in one
transaction. It restores the old foreign keys, drops the four new tables and removes 0003's row from
`drizzle.__drizzle_migrations` so the forward migration can be applied again.

It **refuses** once any account has been deleted, because tombstones have no author and the old
schema requires one. At that point rolling back the schema would mean deleting the tombstones (and,
with the old CASCADE, every reply under them) or inventing an author. Neither is acceptable; fix
forward instead. Before any deletion has happened, the rollback is clean and loses only moderation
history, rate-limit counters and vitals histograms.

Schema rollback and data deletion are separate on purpose: rolling back the schema never restores a
deleted account, and restoring a deleted account is not possible from the application at all.

## Recovering from a mistake

| Situation                                   | Recovery                                                                                                                                                                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A comment hidden by mistake                 | Press Restore on it (owner only), or the SQL below                                                                                                                                                                                         |
| A migration failed halfway                  | Drizzle's Postgres migrator applies pending migrations inside one transaction, so a failure leaves the previous state. Read the error, fix, re-run                                                                                         |
| A migration succeeded but the code is wrong | Roll back the deployment in Vercel; the old code runs on the new schema (see step 1)                                                                                                                                                       |
| A reader deleted their account by mistake   | Not recoverable from the application, by design. Neon's point-in-time restore holds the data for its retention window, but restoring it would undo a deletion the reader asked for: treat it as a privacy decision, not an operational one |

### Moderation without the UI

```sql
begin;
update comment set status = 'hidden', updated_at = now() where id = '<comment id>' and status = 'visible';
insert into moderation_action (comment_id, moderator_id, action, reason)
  values ('<comment id>', '<your user id>', 'hide', '<why>');
commit;
```

Restore is the same with `status = 'visible' ... and status = 'hidden'` and `action = 'restore'`.

## Retention

| Data                        | Kept                                                           |
| --------------------------- | -------------------------------------------------------------- |
| Account, sessions, library  | Until the reader deletes the account                           |
| Sessions                    | 30 days from last refresh                                      |
| A deleted reader's comments | Tombstone row only: no text, no author                         |
| `request_quota` rows        | Pruned when older than a day                                   |
| `rate_limit` rows           | Pruned by Better Auth after their window                       |
| `web_vital_bucket`          | 90 days                                                        |
| `moderation_action`         | Indefinitely; it holds ids and a reason, no comment text       |
| Function logs               | Vercel's log retention for the plan; no PII is written to them |
