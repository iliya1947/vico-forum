ALTER TABLE "forum_topics" ADD COLUMN "solution_version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "forum_topics" ADD CONSTRAINT "forum_topics_solution_version_check" CHECK ("solution_version" >= 0);
