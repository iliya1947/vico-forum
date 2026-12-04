ALTER TABLE "forum_control_request" ADD COLUMN "task_id" uuid;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "target_index" integer;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "step_index" integer;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "manifest_digest" text;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "task_mode" text;--> statement-breakpoint
UPDATE "forum_control_request" SET "task_id"="command_id", "target_index"=0, "step_index"=0, "manifest_digest"="input"->>'manifestDigest', "task_mode"='single' WHERE "command_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD CONSTRAINT "forum_control_request_task_step_unique" UNIQUE("task_id","target_index","step_index");
