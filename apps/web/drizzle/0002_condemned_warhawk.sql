CREATE TABLE "read_article" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"article_slug" text NOT NULL,
	"read_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_article" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"article_slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "notify_on_reply" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "read_article" ADD CONSTRAINT "read_article_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_article" ADD CONSTRAINT "saved_article_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "read_user_article_idx" ON "read_article" USING btree ("user_id","article_slug");--> statement-breakpoint
CREATE INDEX "read_user_at_idx" ON "read_article" USING btree ("user_id","read_at");--> statement-breakpoint
CREATE UNIQUE INDEX "saved_user_article_idx" ON "saved_article" USING btree ("user_id","article_slug");--> statement-breakpoint
CREATE INDEX "saved_user_created_idx" ON "saved_article" USING btree ("user_id","created_at");