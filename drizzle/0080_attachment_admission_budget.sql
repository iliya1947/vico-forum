CREATE TABLE "forum_attachment_admission" (
	"actor_id" text PRIMARY KEY NOT NULL,
	"window_started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "forum_attachment_admission_window_check" CHECK (isfinite("forum_attachment_admission"."window_started_at")),
	CONSTRAINT "forum_attachment_admission_count_check" CHECK ("forum_attachment_admission"."count" between 1 and 20)
);
--> statement-breakpoint
ALTER TABLE "forum_attachment_admission" ADD CONSTRAINT "forum_attachment_admission_actor_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;