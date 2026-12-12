CREATE TABLE "article_draft" (
	"id" uuid PRIMARY KEY NOT NULL,
	"article" text,
	"content" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "article_draft_article_unique" UNIQUE("article")
);
