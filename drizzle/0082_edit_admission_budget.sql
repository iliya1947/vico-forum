CREATE TABLE "forum_edit_admission" (
	"actor_id" text PRIMARY KEY NOT NULL,
	"last_edited_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "forum_edit_admission_timestamp_check" CHECK (isfinite("forum_edit_admission"."last_edited_at"))
);
--> statement-breakpoint
ALTER TABLE "forum_edit_admission" ADD CONSTRAINT "forum_edit_admission_actor_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;