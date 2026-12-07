CREATE TABLE "forum_section_visible_counts" (
	"section_id" text PRIMARY KEY NOT NULL,
	"visible_topic_count" bigint DEFAULT 0 NOT NULL,
	"visible_post_count" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "forum_section_visible_counts_nonnegative" CHECK ("forum_section_visible_counts"."visible_topic_count" >= 0 and "forum_section_visible_counts"."visible_post_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "forum_topic_visible_counts" (
	"topic_id" text PRIMARY KEY NOT NULL,
	"visible_post_count" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "forum_topic_visible_counts_nonnegative" CHECK ("forum_topic_visible_counts"."visible_post_count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "forum_section_visible_counts" ADD CONSTRAINT "forum_section_visible_counts_section_fk" FOREIGN KEY ("section_id") REFERENCES "public"."forum_sections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_topic_visible_counts" ADD CONSTRAINT "forum_topic_visible_counts_topic_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."forum_topics"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Freeze writes to the source relation chain for backfill and installation.
-- Drizzle runs the migration transactionally; these are not runtime locks.
LOCK TABLE "public".forum_sections, "public".forum_topics, "public".forum_posts
  IN SHARE ROW EXCLUSIVE MODE;
--> statement-breakpoint
INSERT INTO "public".forum_topic_visible_counts (topic_id, visible_post_count)
SELECT t.id, count(p.id)
FROM "public".forum_topics t
LEFT JOIN "public".forum_posts p ON p.topic_id = t.id AND NOT p.is_hidden
GROUP BY t.id;
--> statement-breakpoint
INSERT INTO "public".forum_section_visible_counts (section_id, visible_topic_count, visible_post_count)
SELECT s.id, count(t.id), coalesce(sum(c.visible_post_count), 0)::bigint
FROM "public".forum_sections s
LEFT JOIN "public".forum_topics t ON t.section_id = s.id AND NOT t.is_hidden
LEFT JOIN "public".forum_topic_visible_counts c ON c.topic_id = t.id
GROUP BY s.id;
--> statement-breakpoint
CREATE FUNCTION "public".seed_forum_section_visible_counts() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  INSERT INTO "public".forum_section_visible_counts(section_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION "public".maintain_forum_topic_visible_counts() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  previous_section text;
  next_section text;
  post_count bigint := 0;
  change record;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO "public".forum_topic_visible_counts(topic_id) VALUES (NEW.id);
  ELSE
    IF TG_OP = 'UPDATE' AND OLD.section_id = NEW.section_id AND OLD.is_hidden = NEW.is_hidden THEN
      RETURN NEW;
    END IF;
    SELECT visible_post_count INTO STRICT post_count
    FROM "public".forum_topic_visible_counts WHERE topic_id = OLD.id;
    IF NOT OLD.is_hidden THEN previous_section := OLD.section_id; END IF;
  END IF;
  IF TG_OP <> 'DELETE' AND NOT NEW.is_hidden THEN next_section := NEW.section_id; END IF;
  FOR change IN
    SELECT section_id COLLATE "C" AS section_id, sum(delta) AS topic_delta
    FROM (VALUES (previous_section, -1), (next_section, 1)) AS d(section_id, delta)
    WHERE section_id IS NOT NULL
    GROUP BY section_id COLLATE "C"
    HAVING sum(delta) <> 0
    ORDER BY section_id
  LOOP
    -- A section cascade removes the source section before its topics.
    IF TG_OP = 'DELETE' AND NOT EXISTS (
      SELECT 1 FROM "public".forum_sections s WHERE s.id = change.section_id
    ) THEN CONTINUE; END IF;
    UPDATE "public".forum_section_visible_counts
    SET visible_topic_count = visible_topic_count + change.topic_delta,
        visible_post_count = visible_post_count + change.topic_delta * post_count
    WHERE section_id = change.section_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'missing section visibility summary'; END IF;
  END LOOP;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION "public".maintain_forum_post_visible_counts() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  previous_topic text;
  next_topic text;
  change record;
  source record;
  affected_sections text[] := ARRAY[]::text[];
  changes bigint[] := ARRAY[]::bigint[];
BEGIN
  IF TG_OP <> 'INSERT' AND NOT OLD.is_hidden THEN previous_topic := OLD.topic_id; END IF;
  IF TG_OP <> 'DELETE' AND NOT NEW.is_hidden THEN next_topic := NEW.topic_id; END IF;
  IF previous_topic IS NOT DISTINCT FROM next_topic THEN RETURN NULL; END IF;

  -- Existing supported writes lock the authoritative topic before a post.
  -- Explicitly lock affected surviving topics in byte order for direct SQL too.
  FOR change IN
    SELECT topic_id COLLATE "C" AS topic_id, sum(delta) AS post_delta
    FROM (VALUES (previous_topic, -1), (next_topic, 1)) AS d(topic_id, delta)
    WHERE topic_id IS NOT NULL
    GROUP BY topic_id COLLATE "C"
    ORDER BY topic_id
  LOOP
    SELECT t.section_id, t.is_hidden INTO source
    FROM "public".forum_topics t WHERE t.id = change.topic_id FOR NO KEY UPDATE;
    IF NOT FOUND THEN
      -- Topic BEFORE DELETE already removed the entire visible contribution.
      IF TG_OP = 'DELETE' THEN CONTINUE; END IF;
      RAISE EXCEPTION 'missing topic for post visibility summary';
    END IF;
    UPDATE "public".forum_topic_visible_counts
    SET visible_post_count = visible_post_count + change.post_delta
    WHERE topic_id = change.topic_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'missing topic visibility summary'; END IF;
    IF NOT source.is_hidden THEN
      affected_sections := array_append(affected_sections, source.section_id);
      changes := array_append(changes, change.post_delta);
    END IF;
  END LOOP;

  -- Summary rows are the last lock tier, with the same ordering as a move.
  FOR change IN
    SELECT section_id COLLATE "C" AS section_id, sum(delta)::bigint AS post_delta
    FROM unnest(affected_sections, changes) AS d(section_id, delta)
    GROUP BY section_id COLLATE "C"
    HAVING sum(delta) <> 0
    ORDER BY section_id
  LOOP
    UPDATE "public".forum_section_visible_counts
    SET visible_post_count = visible_post_count + change.post_delta
    WHERE section_id = change.section_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'missing section visibility summary'; END IF;
  END LOOP;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION "public".seed_forum_section_visible_counts() FROM PUBLIC;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION "public".maintain_forum_topic_visible_counts() FROM PUBLIC;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION "public".maintain_forum_post_visible_counts() FROM PUBLIC;
--> statement-breakpoint
CREATE TRIGGER forum_section_visible_counts_insert
AFTER INSERT ON "public".forum_sections
FOR EACH ROW EXECUTE FUNCTION "public".seed_forum_section_visible_counts();
--> statement-breakpoint
CREATE TRIGGER forum_topic_visible_counts_insert_update
AFTER INSERT OR UPDATE OF section_id, is_hidden ON "public".forum_topics
FOR EACH ROW EXECUTE FUNCTION "public".maintain_forum_topic_visible_counts();
--> statement-breakpoint
CREATE TRIGGER forum_topic_visible_counts_delete
BEFORE DELETE ON "public".forum_topics
FOR EACH ROW EXECUTE FUNCTION "public".maintain_forum_topic_visible_counts();
--> statement-breakpoint
CREATE TRIGGER forum_post_visible_counts_write
AFTER INSERT OR UPDATE OF topic_id, is_hidden OR DELETE ON "public".forum_posts
FOR EACH ROW EXECUTE FUNCTION "public".maintain_forum_post_visible_counts();
