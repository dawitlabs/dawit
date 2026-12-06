DROP INDEX "comment_author_idempotency_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "comment_author_idempotency_idx" ON "comment" USING btree ("author_id","idempotency_key");