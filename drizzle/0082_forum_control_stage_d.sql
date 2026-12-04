ALTER TABLE "forum_control_request" ADD COLUMN "command_id" uuid;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "replay_of" uuid;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD CONSTRAINT "forum_control_request_command_id_unique" UNIQUE("command_id");
