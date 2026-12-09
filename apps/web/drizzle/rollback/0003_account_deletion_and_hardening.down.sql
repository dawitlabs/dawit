-- Rollback for 0003_account_deletion_and_hardening.
--
-- Run by hand, in one transaction, only with the owner's go-ahead
-- (docs/runbooks/data-migrations.md). Drizzle has no down migrations, so this
-- also removes 0003's row from drizzle's own journal table, which is what lets
-- the forward migration be applied again afterwards.
--
-- Refuses once any account has been deleted. A deleted account leaves
-- tombstone comments with no author, and the pre-0003 schema requires one;
-- restoring NOT NULL would mean inventing an author or deleting the tombstone
-- and, with the old CASCADE, every reply beneath it. Neither is a rollback.
--
-- Data lost on rollback: the moderation history, both rate-limit tables and
-- the field-vitals histograms. Comments a moderator hid stay hidden.

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "comment" WHERE "author_id" IS NULL) THEN
    RAISE EXCEPTION 'rollback refused: comments from deleted accounts exist; see docs/runbooks/data-migrations.md';
  END IF;
END
$$;

ALTER TABLE "comment" DROP CONSTRAINT "comment_author_present";
ALTER TABLE "comment" DROP CONSTRAINT "comment_parent_id_comment_id_fk";
ALTER TABLE "comment" DROP CONSTRAINT "comment_author_id_user_id_fk";
ALTER TABLE "comment" ALTER COLUMN "author_id" SET NOT NULL;
ALTER TABLE "comment" ADD CONSTRAINT "comment_author_id_user_id_fk"
  FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "comment" ADD CONSTRAINT "comment_parent_id_comment_id_fk"
  FOREIGN KEY ("parent_id") REFERENCES "public"."comment"("id") ON DELETE cascade ON UPDATE no action;

DROP TABLE "moderation_action";
DROP TABLE "web_vital_bucket";
DROP TABLE "request_quota";
DROP TABLE "rate_limit";

-- 1796759780886 is 0003's `when` in drizzle/meta/_journal.json.
DELETE FROM "drizzle"."__drizzle_migrations" WHERE "created_at" = 1796759780886;

COMMIT;
