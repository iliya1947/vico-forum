CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;
--> statement-breakpoint
DO $verify$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_extension e
    JOIN pg_catalog.pg_depend d ON d.refobjid = e.oid
    WHERE e.extname = 'vector' AND e.extnamespace = 'public'::regnamespace
      AND d.refclassid = 'pg_catalog.pg_extension'::regclass
      AND d.classid = 'pg_catalog.pg_type'::regclass
      AND d.objid = 'public.vector'::regtype AND d.deptype = 'e'
  ) THEN
    RAISE EXCEPTION 'retrieval requires the public pgvector extension type';
  END IF;
END;
$verify$;
--> statement-breakpoint
CREATE TABLE "forum_retrieval_index" (
  "topic_id" text PRIMARY KEY NOT NULL,
  "source_generation" bigint DEFAULT 1 NOT NULL,
  "status" text DEFAULT 'dirty' NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "next_eligible_at" timestamp with time zone DEFAULT now() NOT NULL,
  "lease_token" uuid,
  "lease_expires_at" timestamp with time zone,
  "work_model_id" text,
  "work_projection_version" integer,
  "indexed_generation" bigint,
  "model_id" text,
  "projection_version" integer,
  "source_signature" text,
  "input_digest" text,
  "embedding" public.vector(256),
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "forum_retrieval_index_generation_check" CHECK (("forum_retrieval_index"."source_generation" > 0)),
  CONSTRAINT "forum_retrieval_index_status_check" CHECK ((("forum_retrieval_index"."status" = 'dirty') OR ("forum_retrieval_index"."status" = 'ready') OR ("forum_retrieval_index"."status" = 'terminal'))),
  CONSTRAINT "forum_retrieval_index_attempts_check" CHECK ((("forum_retrieval_index"."attempts" >= 0) AND ("forum_retrieval_index"."attempts" <= 3))),
  CONSTRAINT "forum_retrieval_index_work_identity_check" CHECK (((("forum_retrieval_index"."work_model_id" IS NULL) AND ("forum_retrieval_index"."work_projection_version" IS NULL)) OR (("forum_retrieval_index"."work_model_id" IS NOT NULL) AND (length("forum_retrieval_index"."work_model_id") >= 1) AND (length("forum_retrieval_index"."work_model_id") <= 256) AND ("forum_retrieval_index"."work_projection_version" IS NOT NULL) AND ("forum_retrieval_index"."work_projection_version" > 0)))),
  CONSTRAINT "forum_retrieval_index_lease_check" CHECK (((("forum_retrieval_index"."lease_token" IS NULL) AND ("forum_retrieval_index"."lease_expires_at" IS NULL)) OR (("forum_retrieval_index"."lease_token" IS NOT NULL) AND ("forum_retrieval_index"."lease_expires_at" IS NOT NULL) AND ("forum_retrieval_index"."status" = 'dirty') AND ("forum_retrieval_index"."work_model_id" IS NOT NULL) AND ("forum_retrieval_index"."attempts" > 0) AND ("forum_retrieval_index"."next_eligible_at" = "forum_retrieval_index"."lease_expires_at")))),
  CONSTRAINT "forum_retrieval_index_embedding_metadata_check" CHECK (((num_nonnulls("forum_retrieval_index"."indexed_generation", "forum_retrieval_index"."model_id", "forum_retrieval_index"."projection_version", "forum_retrieval_index"."source_signature", "forum_retrieval_index"."input_digest", "forum_retrieval_index"."embedding") = 0) OR (num_nonnulls("forum_retrieval_index"."indexed_generation", "forum_retrieval_index"."model_id", "forum_retrieval_index"."projection_version", "forum_retrieval_index"."source_signature", "forum_retrieval_index"."input_digest", "forum_retrieval_index"."embedding") = 6))),
  CONSTRAINT "forum_retrieval_index_embedding_identity_check" CHECK ((("forum_retrieval_index"."indexed_generation" IS NULL) OR (("forum_retrieval_index"."indexed_generation" > 0) AND ("forum_retrieval_index"."indexed_generation" <= "forum_retrieval_index"."source_generation") AND (length("forum_retrieval_index"."model_id") >= 1) AND (length("forum_retrieval_index"."model_id") <= 256) AND ("forum_retrieval_index"."projection_version" > 0) AND (length("forum_retrieval_index"."source_signature") = 64) AND (length("forum_retrieval_index"."input_digest") = 64)))),
  CONSTRAINT "forum_retrieval_index_ready_check" CHECK ((("forum_retrieval_index"."status" <> 'ready') OR (("forum_retrieval_index"."embedding" IS NOT NULL) AND ("forum_retrieval_index"."indexed_generation" = "forum_retrieval_index"."source_generation") AND ("forum_retrieval_index"."work_model_id" IS NOT NULL) AND ("forum_retrieval_index"."work_projection_version" IS NOT NULL) AND ("forum_retrieval_index"."model_id" = "forum_retrieval_index"."work_model_id") AND ("forum_retrieval_index"."projection_version" = "forum_retrieval_index"."work_projection_version")))),
  CONSTRAINT "forum_retrieval_index_terminal_check" CHECK ((("forum_retrieval_index"."status" <> 'terminal') OR ("forum_retrieval_index"."embedding" IS NULL)))
);
--> statement-breakpoint
ALTER TABLE "forum_retrieval_index" ADD CONSTRAINT "forum_retrieval_index_topic_id_forum_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."forum_topics"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "forum_retrieval_index_due_idx" ON "forum_retrieval_index" USING btree ("status", "next_eligible_at", "topic_id");
--> statement-breakpoint
CREATE INDEX "forum_retrieval_index_cleanup_idx" ON "forum_retrieval_index" USING btree ("status", "updated_at", "topic_id");
--> statement-breakpoint
CREATE INDEX "forum_posts_retrieval_order_idx" ON "forum_posts" USING btree ("topic_id", "created_at", "id");
--> statement-breakpoint
CREATE INDEX "forum_posts_retrieval_visible_order_idx" ON "forum_posts" USING btree ("topic_id", "created_at", "id") WHERE not "forum_posts"."is_hidden";
--> statement-breakpoint
CREATE FUNCTION "public".invalidate_forum_retrieval_source() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $function$
DECLARE
  affected text[];
  target_id text;
  discard_embedding boolean := false;
BEGIN
  IF TG_RELID = '"public"."forum_topics"'::regclass THEN
    IF TG_OP = 'UPDATE' THEN
      IF NEW.current_title_revision_id IS NOT DISTINCT FROM OLD.current_title_revision_id
         AND NEW.is_hidden IS NOT DISTINCT FROM OLD.is_hidden
         AND NEW.best_answer_post_id IS NOT DISTINCT FROM OLD.best_answer_post_id THEN
        RETURN NULL;
      END IF;
      discard_embedding := NEW.is_hidden IS DISTINCT FROM OLD.is_hidden;
    END IF;
    affected := ARRAY[NEW.id];
  ELSIF TG_RELID = '"public"."forum_posts"'::regclass THEN
    IF TG_OP = 'INSERT' THEN
      affected := ARRAY[NEW.topic_id];
    ELSIF TG_OP = 'DELETE' THEN
      affected := ARRAY[OLD.topic_id];
      discard_embedding := true;
    ELSE
      IF NEW.topic_id IS NOT DISTINCT FROM OLD.topic_id
         AND NEW.current_revision_id IS NOT DISTINCT FROM OLD.current_revision_id
         AND NEW.is_hidden IS NOT DISTINCT FROM OLD.is_hidden
         AND NEW.created_at IS NOT DISTINCT FROM OLD.created_at THEN
        RETURN NULL;
      END IF;
      affected := ARRAY[OLD.topic_id, NEW.topic_id];
      discard_embedding := NEW.is_hidden IS DISTINCT FROM OLD.is_hidden
        OR NEW.topic_id IS DISTINCT FROM OLD.topic_id;
    END IF;
  ELSIF TG_RELID = '"public"."forum_topic_tags"'::regclass THEN
    IF TG_OP = 'INSERT' THEN
      affected := ARRAY[NEW.topic_id];
    ELSIF TG_OP = 'DELETE' THEN
      affected := ARRAY[OLD.topic_id];
      discard_embedding := true;
    ELSE
      IF NEW.topic_id IS NOT DISTINCT FROM OLD.topic_id
         AND NEW.tag_key IS NOT DISTINCT FROM OLD.tag_key THEN
        RETURN NULL;
      END IF;
      affected := ARRAY[OLD.topic_id, NEW.topic_id];
      discard_embedding := true;
    END IF;
  ELSE
    RAISE EXCEPTION 'unexpected retrieval invalidation source';
  END IF;

  -- Owner-rights only for this fixed derived write. Old web binaries retain
  -- canonical write access during schema-first rollout before new grants.
  -- No callable general-purpose authority, no dynamic SQL or source text.
  -- A cascaded deletion with no surviving topic does not recreate work.
  FOR target_id IN SELECT DISTINCT id FROM unnest(affected) AS a(id) ORDER BY id LOOP
      INSERT INTO "public"."forum_retrieval_index" AS i (topic_id, status)
      SELECT id, CASE WHEN is_hidden THEN 'terminal' ELSE 'dirty' END
        FROM "public"."forum_topics" WHERE id = target_id
      ON CONFLICT (topic_id) DO UPDATE SET
        source_generation = i.source_generation + 1,
        status = EXCLUDED.status, attempts = 0,
        next_eligible_at = clock_timestamp(), updated_at = clock_timestamp(),
        lease_token = NULL, lease_expires_at = NULL,
        work_model_id = NULL, work_projection_version = NULL,
        indexed_generation = CASE WHEN discard_embedding OR EXCLUDED.status = 'terminal' THEN NULL ELSE i.indexed_generation END,
        model_id = CASE WHEN discard_embedding OR EXCLUDED.status = 'terminal' THEN NULL ELSE i.model_id END,
        projection_version = CASE WHEN discard_embedding OR EXCLUDED.status = 'terminal' THEN NULL ELSE i.projection_version END,
        source_signature = CASE WHEN discard_embedding OR EXCLUDED.status = 'terminal' THEN NULL ELSE i.source_signature END,
        input_digest = CASE WHEN discard_embedding OR EXCLUDED.status = 'terminal' THEN NULL ELSE i.input_digest END,
        embedding = CASE WHEN discard_embedding OR EXCLUDED.status = 'terminal' THEN NULL ELSE i.embedding END;
  END LOOP;
  RETURN NULL;
END;
$function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION "public".invalidate_forum_retrieval_source() FROM PUBLIC;
--> statement-breakpoint
CREATE TRIGGER forum_topics_retrieval_invalidate AFTER INSERT OR UPDATE OF current_title_revision_id, is_hidden, best_answer_post_id ON "forum_topics" FOR EACH ROW EXECUTE FUNCTION "public".invalidate_forum_retrieval_source();
--> statement-breakpoint
CREATE TRIGGER forum_posts_retrieval_invalidate AFTER INSERT OR UPDATE OF topic_id, current_revision_id, is_hidden, created_at OR DELETE ON "forum_posts" FOR EACH ROW EXECUTE FUNCTION "public".invalidate_forum_retrieval_source();
--> statement-breakpoint
CREATE TRIGGER forum_topic_tags_retrieval_invalidate AFTER INSERT OR UPDATE OF topic_id, tag_key OR DELETE ON "forum_topic_tags" FOR EACH ROW EXECUTE FUNCTION "public".invalidate_forum_retrieval_source();
