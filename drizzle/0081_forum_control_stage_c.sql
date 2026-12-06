ALTER TABLE "forum_control_request" ADD COLUMN "tool" text DEFAULT 'read_admin_overview' NOT NULL;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "input" jsonb;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "artifact_id" uuid;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "artifact" jsonb;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "outcome_code" text;--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD COLUMN "artifact_expires_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "forum_control_request_artifact_expires_idx" ON "forum_control_request" USING btree ("artifact_expires_at");--> statement-breakpoint
ALTER TABLE "forum_control_request" ADD CONSTRAINT "forum_control_request_artifact_id_unique" UNIQUE("artifact_id");