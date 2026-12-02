CREATE TABLE "workers_ai_attempts" (
	"account_key" text NOT NULL,
	"occurrence_key" text NOT NULL,
	"subject_key" text,
	"consultation_key" text,
	"turn_key" text,
	"purpose" text NOT NULL,
	"micro_neurons" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"finish_requested_at" timestamp with time zone,
	CONSTRAINT "workers_ai_attempts_account_key_occurrence_key_pk" PRIMARY KEY("account_key","occurrence_key"),
	CONSTRAINT "workers_ai_attempts_keys_check" CHECK ("workers_ai_attempts"."occurrence_key" ~ '^[a-f0-9]{64}$' and ("workers_ai_attempts"."subject_key" is null or "workers_ai_attempts"."subject_key" ~ '^[a-f0-9]{64}$') and ("workers_ai_attempts"."consultation_key" is null or "workers_ai_attempts"."consultation_key" ~ '^[a-f0-9]{64}$') and ("workers_ai_attempts"."turn_key" is null or "workers_ai_attempts"."turn_key" ~ '^[a-f0-9]{64}$')),
	CONSTRAINT "workers_ai_attempts_purpose_check" CHECK ("workers_ai_attempts"."purpose" in ('turn', 'query', 'document', 'generation', 'translation')),
	CONSTRAINT "workers_ai_attempts_units_check" CHECK ("workers_ai_attempts"."micro_neurons" >= 0 and "workers_ai_attempts"."micro_neurons" <= 10000000000 and ("workers_ai_attempts"."purpose" = 'turn') = ("workers_ai_attempts"."micro_neurons" = 0)),
	CONSTRAINT "workers_ai_attempts_expiry_check" CHECK ("workers_ai_attempts"."expires_at" > "workers_ai_attempts"."created_at")
);
--> statement-breakpoint
CREATE TABLE "workers_ai_budget" (
	"account_key" text PRIMARY KEY NOT NULL,
	"identity_key_proof" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"reserved" bigint DEFAULT 0 NOT NULL,
	"interactive" bigint DEFAULT 0 NOT NULL,
	"backfill" bigint DEFAULT 0 NOT NULL,
	"calls" integer DEFAULT 0 NOT NULL,
	"ai_calls" integer DEFAULT 0 NOT NULL,
	"turns" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "workers_ai_budget_key_check" CHECK ("workers_ai_budget"."account_key" ~ '^[a-f0-9]{64}
	CONSTRAINT "workers_ai_budget_units_check" CHECK ("workers_ai_budget"."reserved" >= 0 and "workers_ai_budget"."reserved" <= 10000000000 and "workers_ai_budget"."interactive" >= 0 and "workers_ai_budget"."backfill" >= 0 and "workers_ai_budget"."interactive" + "workers_ai_budget"."backfill" <= "workers_ai_budget"."reserved" and "workers_ai_budget"."calls" >= 0 and "workers_ai_budget"."ai_calls" >= 0 and "workers_ai_budget"."ai_calls" <= "workers_ai_budget"."calls" and "workers_ai_budget"."turns" >= 0)
);
--> statement-breakpoint
ALTER TABLE "workers_ai_attempts" ADD CONSTRAINT "workers_ai_attempts_account_key_workers_ai_budget_account_key_fk" FOREIGN KEY ("account_key") REFERENCES "public"."workers_ai_budget"("account_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "workers_ai_attempts_active_idx" ON "workers_ai_attempts" USING btree ("account_key","completed_at","expires_at");--> statement-breakpoint
CREATE INDEX "workers_ai_attempts_subject_idx" ON "workers_ai_attempts" USING btree ("account_key","subject_key","created_at");--> statement-breakpoint
CREATE INDEX "workers_ai_attempts_consultation_idx" ON "workers_ai_attempts" USING btree ("account_key","consultation_key","created_at");),
	CONSTRAINT "workers_ai_budget_identity_key_proof_check" CHECK ("workers_ai_budget"."identity_key_proof" ~ '^[a-f0-9]{64}
	CONSTRAINT "workers_ai_budget_units_check" CHECK ("workers_ai_budget"."reserved" >= 0 and "workers_ai_budget"."reserved" <= 10000000000 and "workers_ai_budget"."interactive" >= 0 and "workers_ai_budget"."backfill" >= 0 and "workers_ai_budget"."interactive" + "workers_ai_budget"."backfill" <= "workers_ai_budget"."reserved" and "workers_ai_budget"."calls" >= 0 and "workers_ai_budget"."ai_calls" >= 0 and "workers_ai_budget"."ai_calls" <= "workers_ai_budget"."calls" and "workers_ai_budget"."turns" >= 0)
);
--> statement-breakpoint
ALTER TABLE "workers_ai_attempts" ADD CONSTRAINT "workers_ai_attempts_account_key_workers_ai_budget_account_key_fk" FOREIGN KEY ("account_key") REFERENCES "public"."workers_ai_budget"("account_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "workers_ai_attempts_active_idx" ON "workers_ai_attempts" USING btree ("account_key","completed_at","expires_at");--> statement-breakpoint
CREATE INDEX "workers_ai_attempts_subject_idx" ON "workers_ai_attempts" USING btree ("account_key","subject_key","created_at");--> statement-breakpoint
CREATE INDEX "workers_ai_attempts_consultation_idx" ON "workers_ai_attempts" USING btree ("account_key","consultation_key","created_at");),
	CONSTRAINT "workers_ai_budget_units_check" CHECK ("workers_ai_budget"."reserved" >= 0 and "workers_ai_budget"."reserved" <= 10000000000 and "workers_ai_budget"."interactive" >= 0 and "workers_ai_budget"."backfill" >= 0 and "workers_ai_budget"."interactive" + "workers_ai_budget"."backfill" <= "workers_ai_budget"."reserved" and "workers_ai_budget"."calls" >= 0 and "workers_ai_budget"."ai_calls" >= 0 and "workers_ai_budget"."ai_calls" <= "workers_ai_budget"."calls" and "workers_ai_budget"."turns" >= 0)
);
--> statement-breakpoint
ALTER TABLE "workers_ai_attempts" ADD CONSTRAINT "workers_ai_attempts_account_key_workers_ai_budget_account_key_fk" FOREIGN KEY ("account_key") REFERENCES "public"."workers_ai_budget"("account_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "workers_ai_attempts_active_idx" ON "workers_ai_attempts" USING btree ("account_key","completed_at","expires_at");--> statement-breakpoint
CREATE INDEX "workers_ai_attempts_subject_idx" ON "workers_ai_attempts" USING btree ("account_key","subject_key","created_at");--> statement-breakpoint
CREATE INDEX "workers_ai_attempts_consultation_idx" ON "workers_ai_attempts" USING btree ("account_key","consultation_key","created_at");