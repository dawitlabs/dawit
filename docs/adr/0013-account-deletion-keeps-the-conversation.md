# 0013. Deleting an account removes the reader, not the conversation

Date: 2026-12-08 (R01). Status: accepted, implemented.

## Context

Readers could not delete their own accounts (R00 D5), and the schema made adding it dangerous: both
`comment.author_id` and `comment.parent_id` were `ON DELETE CASCADE`, so deleting one user deleted
every reply anyone had written beneath their comments (D4). Deletion has to honour two parties at
once: the reader leaving, whose words and data should go, and the readers who answered them, whose
words should stay.

## Decision

- A deleted reader's comments become **tombstones**: text cleared, author link `NULL`, status
  `deleted`. The row stays only so replies keep a parent; it renders as "This comment was removed."
- `author_id` is `ON DELETE SET NULL`, and the CHECK `comment_author_present` allows a missing author
  only on a `deleted` comment. A user delete that skipped the tombstone step cannot commit.
- `parent_id` is `ON DELETE RESTRICT`. A comment with replies cannot be hard-deleted by any path.
- Everything private cascades with the user: sessions, provider accounts, reactions, saved and read
  lists. Verification and reset tokens are deleted in the same transaction.
- One transaction, typed confirmation, a sign-in within the last 30 minutes, cookies cleared.
- Moderation history survives (`moderator_id SET NULL`), holding ids and a reason, no text.

## Consequences

- Others' replies survive every deletion, proven against Postgres and through HTTP.
- Reaction totals drop when a reader leaves; that is their data.
- Signing in again with the same provider makes a new, empty account. Nothing re-links.
- The 0003 rollback refuses once any account has been deleted, because the old schema cannot hold a
  tombstone. Fixing forward is the only path after that point (`docs/runbooks/data-migrations.md`).
- Rejected: anonymising comments but keeping their text. It keeps words their author asked to remove,
  and "anonymous" text in a small community is often still attributable.
