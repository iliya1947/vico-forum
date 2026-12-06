CREATE TABLE "forum_control_budget" (
	"window_start" timestamp with time zone PRIMARY KEY NOT NULL,
	"requests" integer DEFAULT 0 NOT NULL,
	"recoveries" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "forum_control_budget_nonnegative" CHECK ("forum_control_budget"."requests" >= 0 and "forum_control_budget"."recoveries" >= 0)
);
--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "recovery_reserved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "recovery_comment_id" text;