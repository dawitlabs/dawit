CREATE TABLE "note" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"body" text NOT NULL,
	"body_html" text NOT NULL,
	"persona" text NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"link" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "note_status_known" CHECK ("note"."status" in ('draft', 'published')),
	CONSTRAINT "note_published_has_date" CHECK ("note"."status" = 'draft' or "note"."published_at" is not null)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "note_slug_idx" ON "note" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "note_published_idx" ON "note" USING btree ("status","published_at" DESC NULLS LAST);