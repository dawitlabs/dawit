CREATE TABLE "page_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"path" text NOT NULL,
	"article_slug" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"utm_content" text,
	"utm_term" text,
	"ref_host" text,
	"outbound_host" text,
	"visitor" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "page_event_kind_known" CHECK ("page_event"."kind" in ('view', 'read', 'outbound'))
);
--> statement-breakpoint
CREATE INDEX "page_event_at_idx" ON "page_event" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "page_event_path_at_idx" ON "page_event" USING btree ("path","created_at");--> statement-breakpoint
CREATE INDEX "page_event_source_at_idx" ON "page_event" USING btree ("utm_source","created_at");