ALTER TABLE "owner_attempt_patterns" DROP CONSTRAINT "owner_attempt_patterns_kind_check";--> statement-breakpoint
ALTER TABLE "owner_attempt_telemetry_state" DROP CONSTRAINT "owner_attempt_telemetry_state_quota_check";--> statement-breakpoint
ALTER TABLE "user_measure_appeals" DROP CONSTRAINT "user_measure_appeals_resolution_check";--> statement-breakpoint
ALTER TABLE "owner_attempt_patterns" ADD CONSTRAINT "owner_attempt_patterns_kind_check" CHECK ("owner_attempt_patterns"."surface" in ('auth', 'access')
      and "owner_attempt_patterns"."operation" in (
        'sign-up', 'sign-in', 'method-link', 'password-change',
        'session-revoke', 'session-revoke-all', 'sign-out',
        'registration-admission', 'registration-challenge', 'owner-guard', 'email-verification', 'verification-send',
        'password-reset-request', 'password-reset', 'password-create', 'email-change', 'unlink-account'
      )
      and "owner_attempt_patterns"."outcome" in ('denied', 'failed', 'rate-limited', 'unavailable')
      and (("owner_attempt_patterns"."http_status" is not null and "owner_attempt_patterns"."http_status" between 400 and 599 and "owner_attempt_patterns"."direct_code" is null)
        or ("owner_attempt_patterns"."http_status" is null and "owner_attempt_patterns"."direct_code" is not null and "owner_attempt_patterns"."direct_code" in (
          'unauthorized', 'forbidden', 'invalid', 'rate-limited', 'unavailable'
        ))));--> statement-breakpoint
ALTER TABLE "owner_attempt_telemetry_state" ADD CONSTRAINT "owner_attempt_telemetry_state_quota_check" CHECK (("owner_attempt_telemetry_state"."slot" in ('quota.authenticated', 'quota.anonymous')
      and "owner_attempt_telemetry_state"."capacity" is not null and "owner_attempt_telemetry_state"."capacity" = 256 and "owner_attempt_telemetry_state"."used" between 0 and "owner_attempt_telemetry_state"."capacity")
      or ("owner_attempt_telemetry_state"."slot" not in ('quota.authenticated', 'quota.anonymous')
        and "owner_attempt_telemetry_state"."capacity" is null and "owner_attempt_telemetry_state"."used" = 0));--> statement-breakpoint
ALTER TABLE "user_measure_appeals" ADD CONSTRAINT "user_measure_appeals_resolution_check" CHECK ((
    "user_measure_appeals"."status" = 'pending' and "user_measure_appeals"."reviewer_user_id" is null and "user_measure_appeals"."resolved_at" is null
      and "user_measure_appeals"."reviewer_explanation" is null and "user_measure_appeals"."remedy" is null
  ) or (
    "user_measure_appeals"."status" = 'rejected' and "user_measure_appeals"."reviewer_user_id" is not null and "user_measure_appeals"."resolved_at" is not null
      and "user_measure_appeals"."reviewer_explanation" is not null and "user_measure_appeals"."remedy" is null
  ) or (
    "user_measure_appeals"."status" = 'accepted' and "user_measure_appeals"."reviewer_user_id" is not null and "user_measure_appeals"."resolved_at" is not null
      and "user_measure_appeals"."reviewer_explanation" is not null and "user_measure_appeals"."remedy" is not null and "user_measure_appeals"."remedy" in ('lift', 'change')
  ) or (
    "user_measure_appeals"."status" = 'moot' and "user_measure_appeals"."reviewer_user_id" is null and "user_measure_appeals"."remedy" is null
  ));--> statement-breakpoint
-- Resolve permanent Complaint tables explicitly; preserve the accepted body and lock semantics.
CREATE OR REPLACE FUNCTION "public".guard_complaint_case_identity() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
 IF TG_OP = 'INSERT' THEN
  IF NEW.previous_case_id IS NOT NULL THEN
   PERFORM 1 FROM "public".forum_complaint_cases pc
    JOIN "public".forum_complaint_targets pt ON pt.id=pc.target_id
    JOIN "public".forum_complaint_targets nt ON nt.id=NEW.target_id
    WHERE pc.id=NEW.previous_case_id AND pt.kind=nt.kind AND pt.topic_id=nt.topic_id
      AND pt.post_id IS NOT DISTINCT FROM nt.post_id
      AND (pc.target_id<>NEW.target_id OR pc.state='resolved')
    FOR SHARE OF pc;
   IF NOT FOUND THEN
    RAISE EXCEPTION 'previous case must belong to the same content; same-revision predecessor must be resolved' USING ERRCODE = '23514';
   END IF;
  END IF;
 ELSE
  IF (NEW.id,NEW.target_id,NEW.previous_case_id,NEW.created_at)
     IS DISTINCT FROM (OLD.id,OLD.target_id,OLD.previous_case_id,OLD.created_at) THEN
   RAISE EXCEPTION 'case target identity is immutable' USING ERRCODE = '55000';
  END IF;
 END IF;
 RETURN NEW;
END;
$$;
