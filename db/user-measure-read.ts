import type { Pool, PoolClient } from "pg";
import { PostgresAuthorizationRepository } from "./authorization-repository";
import { assertNoActiveUserMeasureRestrictionPg } from "./user-measure-policy";
import { validOwnerUserId } from "../app/authorization/owner";
import { assertUserMeasureAuthority, rawUserMeasurePermissions, requireUserMeasureOwnerId,
  UserMeasureForbiddenError, BLOCK_MANAGE_PERMISSION, type UserMeasureAuthorityLevel } from "./user-measure-authority";
import { UserMeasureNotFoundError, UserMeasureConflictError } from "./user-measures";
import type { UserMeasureRestrictionId } from "../app/admin/user-measure-restrictions";
import { takeReadPage, type TimedReadCursor } from "./read-page";

export type UserMeasureDisplayStatus = "active" | "expired" | "lifted";
export type UserMeasureAppealDisplayStatus = "pending" | "rejected" | "accepted" | "moot";
export type MeasureHistoryAction =
  "measure.created" | "measure.changed" | "measure.lifted" | "measure.appealResolved";
export interface UserMeasureSummary {
  id: string;
  createdAt: string;
  expiresAt: string | null;
  liftedAt: string | null;
  version: number;
  initialReason: string;
  latestChangeReason: string | null;
  status: UserMeasureDisplayStatus;
  restrictions: UserMeasureRestrictionId[];
  usedAppeals: number;
  pendingAppeal: boolean;
}
export interface UserMeasureAppealView {
  id: string; ordinal: number; body: string; status: UserMeasureAppealDisplayStatus;
  createdAt: string; resolvedAt: string | null;
  explanation: string | null; remedy: "change" | "lift" | null;
}
export interface UserMeasureTimelineState {
  version: number; restrictions: UserMeasureRestrictionId[];
  expiresAt: string | null; lifted: boolean;
}
export interface UserMeasureTimelineEvent {
  action: MeasureHistoryAction; occurredAt: string; reason: string | null;
  before: UserMeasureTimelineState | null; after: UserMeasureTimelineState;
  outcome: "accepted" | "rejected" | null; remedy: "change" | "lift" | null;
}
export interface UserMeasureDetail extends UserMeasureSummary {
  appeals: UserMeasureAppealView[];
  timeline: UserMeasureTimelineEvent[];
}
export interface UserMeasureTargetView {
  id: string; name: string; measures: UserMeasureSummary[];
}

/** Private reviewer discovery. Only entries currently actionable by this actor are returned. */
export interface UserMeasurePendingAppeal {
  id: string; measureId: string; ordinal: number; submittedAt: string;
  targetUserId: string; targetName: string;
}
export interface UserMeasurePendingAppealPage {
  appeals: UserMeasurePendingAppeal[];
  nextPage: number | null;
}

interface MeasureRow {
  id: string; created_at: Date; expires_at: Date | null; lifted_at: Date | null;
  version: number; initial_reason: string; latest_change_reason: string | null;
  status: UserMeasureDisplayStatus; used_appeals: number; pending_appeal: boolean;
}
// The list and exact-ID readers share the native summary projection.
const measureSummarySelect = `select m.id,m.created_at,m.expires_at,m.lifted_at,
      m.version,m.initial_reason,m.latest_change_reason,
      case when m.lifted_at is not null then 'lifted'
        when m.expires_at is not null and m.expires_at <= clock_timestamp() then 'expired'
        else 'active' end as status,
      (select count(*)::int from user_measure_appeals a where a.measure_id=m.id) as used_appeals,
      exists (select 1 from user_measure_appeals a where a.measure_id=m.id
        and a.status='pending' and m.lifted_at is null
        and (m.expires_at is null or m.expires_at>clock_timestamp())) as pending_appeal`;
const measureTimelineExcerptLimit = 200;

interface AppealRow {
  id: string; ordinal: number; body: string; status: UserMeasureAppealDisplayStatus;
  created_at: Date; resolved_at: Date | null;
  reviewer_explanation: string | null; remedy: "change" | "lift" | null;
}
interface HistoryRow {
  action: MeasureHistoryAction; occurred_at: Date; reason: string | null;
  before_version: string | null; after_version: string;
  before_restrictions: UserMeasureRestrictionId[] | null;
  after_restrictions: UserMeasureRestrictionId[] | null;
  before_expiry: string | null; after_expiry: string | null;
  before_lifted: string | null; after_lifted: string | null;
  outcome: "accepted" | "rejected" | null; remedy: "change" | "lift" | null;
}

/**
 * A purpose-built allowlist projection. Never return user_measures.*, appeal reviewer_user_id,
 * admin_history actor_id/actor_label, or raw context to the subject's route data.
 */
export class PostgresUserMeasureReader {
  constructor(private readonly pool: Pool, private readonly ownerUserId: string | undefined) {}

  /** Only child-key hints for the authenticated viewer; no reason, issuer or History. */
  async activeRestrictions(subjectId: string): Promise<UserMeasureRestrictionId[]> {
    return this.read(async client => {
      const rows = await client.query<{ restriction_key: UserMeasureRestrictionId }>(`
        select distinct child.restriction_key
        from user_measure_restrictions child
        join user_measures measure on measure.id=child.measure_id
        where measure.target_user_id=$1 and child.enabled=true
          and ($2::text is null or measure.target_user_id <> $2)
          and measure.lifted_at is null
          and (measure.expires_at is null or measure.expires_at>clock_timestamp())
        order by child.restriction_key
      `,[subjectId, validOwnerUserId(this.ownerUserId) ?? null]);
      return rows.rows.map(row=>row.restriction_key);
    });
  }

  async ownList(subjectId: string): Promise<UserMeasureSummary[]> {
    return this.read(client => this.listForSubject(client, subjectId));
  }

  async ownDetail(subjectId: string, measureId: string): Promise<UserMeasureDetail> {
    return this.read(async client => {
      const belongs = await client.query<{ id: string }>(
        "select id from user_measures where id=$1 and target_user_id=$2",
        [measureId, subjectId],
      );
      if (!belongs.rows[0]) throw new UserMeasureNotFoundError("measure not found");
      return this.detailForMeasure(client, measureId);
    });
  }

  /** Independent blocks.manage authority grants no broad user directory snapshot. */
  async adminTarget(actorId: string, targetId: string): Promise<UserMeasureTargetView> {
    return (await this.readTarget(actorId, targetId)).target;
  }

  adminTargetMeasuresPage(actorId: string, targetId: string, before?: TimedReadCursor) {
    return this.readTarget(actorId, targetId, 20, before);
  }

  private readTarget(actorId: string, targetId: string, size?: number, before?: TimedReadCursor) {
    return this.adminRead(actorId, targetId, async client => {
      const users = await client.query<{ id: string; name: string }>(
        'select id,name from "user" where id=$1', [targetId],
      );
      if (!users.rows[0]) throw new UserMeasureNotFoundError("target not found");
      const { items, next } = await this.readSubjectMeasures(client, targetId, size, before);
      return { target: { ...users.rows[0], measures: items }, next };
    });
  }

  async adminDetail(actorId: string, measureId: string): Promise<UserMeasureDetail & {
    targetUserId: string; targetName: string; canMutate: boolean;
  }> {
    return this.readAdminDetail(actorId, measureId);
  }

  /** Bounded model-facing excerpt. The extra row proves partial coverage.
   * The ordinary web and own-detail routes keep their full timeline. */
  async adminDetailExcerpt(actorId: string, measureId: string) {
    const detail = await this.readAdminDetail(actorId, measureId, measureTimelineExcerptLimit + 1);
    return {
      detail: { ...detail, timeline: detail.timeline.slice(0, measureTimelineExcerptLimit) },
      partial: detail.timeline.length > measureTimelineExcerptLimit,
    };
  }

  private readAdminDetail(actorId: string, measureId: string, timelineLimit?: number) {
    return this.adminRead(actorId, null, async (client, actorLevel) => {
      // The actual authority guard is performed inside adminRead after the target pointer.
      const row = await client.query<{ target_user_id: string; name: string; issuer_authority_floor: number }>(
        `select m.target_user_id, m.issuer_authority_floor, u.name from user_measures m
          join "user" u on u.id=m.target_user_id where m.id=$1`, [measureId],
      );
      if (!row.rows[0]) throw new UserMeasureNotFoundError("measure not found");
      return {
        ...(await this.detailForMeasure(client, measureId, timelineLimit)),
        targetUserId: row.rows[0].target_user_id,
        targetName: row.rows[0].name,
        // Admin-only mutation hint. Read visibility stays governed by target hierarchy.
        canMutate: actorLevel >= row.rows[0].issuer_authority_floor,
      };
    }, measureId);
  }

  /**
   * Discover pending AP-10 appeals without granting a general Users directory.
   * The authorization mutation lock protects raw target hierarchy and issuer floor for
   * every returned item. A bounded page cannot reveal denied target identities.
   */
  async adminPendingAppeals(actorId: string, page = 0): Promise<UserMeasurePendingAppealPage> {
    if (!Number.isSafeInteger(page) || page < 0 || page > 1000) {
      throw new UserMeasureConflictError("invalid pending appeal page");
    }
    const ownerId = requireUserMeasureOwnerId(this.ownerUserId);
    return this.read(async client => {
      const lock = await client.query("select id from authz_mutation_lock where id=1 for update");
      if (lock.rowCount !== 1) throw new UserMeasureConflictError("authorization lock missing");
      await assertNoActiveUserMeasureRestrictionPg(client, actorId, "admin.usersAccess", ownerId);
      const authorization = new PostgresAuthorizationRepository(this.pool, ownerId);
      const actor = await authorization.resolveUser(actorId, client);
      const actorRawPermissions = rawUserMeasurePermissions(actor);
      if (actorId !== ownerId && !actorRawPermissions.has(BLOCK_MANAGE_PERMISSION)) throw new UserMeasureForbiddenError();

      const result = await client.query<{
        id: string; measure_id: string; ordinal: number; created_at: Date;
        target_user_id: string; target_name: string; issuer_authority_floor: number;
      }>(`select a.id,a.measure_id,a.ordinal,a.created_at,
        m.target_user_id,m.issuer_authority_floor,u.name as target_name
        from user_measure_appeals a
        join user_measures m on m.id=a.measure_id
        join "user" u on u.id=m.target_user_id
        where a.status='pending' and m.lifted_at is null
          and (m.expires_at is null or m.expires_at>clock_timestamp())
        order by a.created_at desc,a.id desc limit 26 offset $1`, [page * 25]);

      const appeals: UserMeasurePendingAppeal[] = [];
      for (const item of result.rows.slice(0,25)) {
        const target = await authorization.resolveUser(item.target_user_id, client);
        try {
          assertUserMeasureAuthority({
            actorId, targetUserId:item.target_user_id, ownerUserId:ownerId,
            actorRawPermissions, targetRawPermissions:rawUserMeasurePermissions(target),
            issuerAuthorityFloor:item.issuer_authority_floor,
          });
        } catch(error) {
          if (error instanceof UserMeasureForbiddenError) continue;
          throw error;
        }
        appeals.push({
          id:item.id,measureId:item.measure_id,ordinal:item.ordinal,
          submittedAt:item.created_at.toISOString(),
          targetUserId:item.target_user_id,targetName:item.target_name,
        });
      }
      return { appeals, nextPage:result.rows.length>25?page+1:null };
    }, false);
  }

  private async adminRead<T>(
    actorId: string, targetId: string | null,
    task: (client: PoolClient, actorLevel: UserMeasureAuthorityLevel) => Promise<T>,
    measureId?: string,
  ): Promise<T> {
    const ownerId = requireUserMeasureOwnerId(this.ownerUserId);
    return this.read(async client => {
      const lock = await client.query("select id from authz_mutation_lock where id=1 for update");
      if (lock.rowCount !== 1) throw new UserMeasureConflictError("authorization lock missing");
      // Reject before any private target/measure details, independently of raw authority.
      await assertNoActiveUserMeasureRestrictionPg(client, actorId, "admin.usersAccess", ownerId);
      let subject = targetId;
      if (measureId) {
        const rows = await client.query<{ target_user_id: string }>(
          "select target_user_id from user_measures where id=$1", [measureId],
        );
        if (!rows.rows[0]) throw new UserMeasureNotFoundError("measure not found");
        subject = rows.rows[0].target_user_id;
      }
      if (!subject) throw new UserMeasureNotFoundError("target not found");
      const authorization = new PostgresAuthorizationRepository(this.pool, ownerId);
      const [actor, target] = await Promise.all([
        authorization.resolveUser(actorId, client),
        authorization.resolveUser(subject, client),
      ]);
      const actorLevel = assertUserMeasureAuthority({
        actorId, targetUserId: subject, ownerUserId: ownerId,
        actorRawPermissions: rawUserMeasurePermissions(actor),
        targetRawPermissions: rawUserMeasurePermissions(target),
      });
      return task(client, actorLevel);
    }, false);
  }

  private async listForSubject(client: PoolClient, subjectId: string): Promise<UserMeasureSummary[]> {
    return (await this.readSubjectMeasures(client, subjectId)).items;
  }

  private async readSubjectMeasures(client: PoolClient, subjectId: string, size?: number, before?: TimedReadCursor) {
    const rows = await client.query<MeasureRow & { cursor_created_at: string }>(`${measureSummarySelect},
      to_char(m.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as cursor_created_at
      from user_measures m
      where m.target_user_id=$1
        and ($2::timestamptz is null or (m.created_at,m.id) < ($2::timestamptz,$3::uuid))
      order by m.created_at desc,m.id desc limit $4::integer`,
      [subjectId, before?.createdAt ?? null, before?.id ?? null, size === undefined ? null : size + 1]);
    const { items, next } = takeReadPage(rows.rows, size, row => ({ id: row.id, createdAt: row.cursor_created_at }));
    return { items: await Promise.all(items.map(row => this.summary(client, row))), next };
  }

  private async summary(client: PoolClient, row: MeasureRow): Promise<UserMeasureSummary> {
    const restrictions = await client.query<{ restriction_key: UserMeasureRestrictionId }>(
      `select restriction_key from user_measure_restrictions where measure_id=$1 and enabled
        order by restriction_key`, [row.id],
    );
    return {
      id: row.id, createdAt: row.created_at.toISOString(),
      expiresAt: row.expires_at?.toISOString() ?? null, liftedAt: row.lifted_at?.toISOString() ?? null,
      version: row.version, initialReason: row.initial_reason,
      latestChangeReason: row.latest_change_reason, status: row.status,
      restrictions: restrictions.rows.map(x => x.restriction_key),
      usedAppeals: row.used_appeals, pendingAppeal: row.pending_appeal,
    };
  }

  private async detailForMeasure(client: PoolClient, measureId: string, timelineLimit?: number): Promise<UserMeasureDetail> {
    const selected = await client.query<MeasureRow>(
      `${measureSummarySelect} from user_measures m where m.id=$1`, [measureId]);
    if (!selected.rows[0]) throw new UserMeasureNotFoundError("measure not found");
    const summary = await this.summary(client, selected.rows[0]);
    const appeals = await client.query<AppealRow>(`select a.id,a.ordinal,a.body,a.created_at,a.resolved_at,
      a.reviewer_explanation,a.remedy,
      case when a.status='pending' and (m.lifted_at is not null or
        (m.expires_at is not null and m.expires_at <= clock_timestamp())) then 'moot'
        else a.status end as status
      from user_measure_appeals a join user_measures m on m.id=a.measure_id
      where a.measure_id=$1 order by a.ordinal`, [measureId]);
    const events = await client.query<HistoryRow>(`select action,occurred_at,reason,
      context #>> '{before,version}' as before_version,
      context #>> '{after,version}' as after_version,
      context #> '{before,restrictions}' as before_restrictions,
      context #> '{after,restrictions}' as after_restrictions,
      context #>> '{before,expiresAt}' as before_expiry,
      context #>> '{after,expiresAt}' as after_expiry,
      context #>> '{before,lifted}' as before_lifted,
      context #>> '{after,lifted}' as after_lifted,
      context->>'outcome' as outcome,context->>'remedy' as remedy
      from admin_history where target_type='user-measure' and target_id=$1 order by position limit $2::integer`,
      [measureId, timelineLimit ?? null]);
    return {
      ...summary,
      appeals: appeals.rows.map(a => ({
        id:a.id,ordinal:a.ordinal,body:a.body,status:a.status,
        createdAt:a.created_at.toISOString(),resolvedAt:a.resolved_at?.toISOString()??null,
        explanation:a.reviewer_explanation,remedy:a.remedy,
      })),
      timeline: events.rows.map(e => ({
        action:e.action, occurredAt:e.occurred_at.toISOString(),reason:e.reason,
        before:e.before_version === null ? null : {
          version:Number(e.before_version),
          restrictions:e.before_restrictions ?? [],
          expiresAt:e.before_expiry, lifted:e.before_lifted === "true",
        },
        after:{
          version:Number(e.after_version),
          restrictions:e.after_restrictions ?? [],
          expiresAt:e.after_expiry,lifted:e.after_lifted === "true",
        },
        outcome:e.outcome,remedy:e.remedy,
      })),
    };
  }

  private async read<T>(operation: (client: PoolClient) => Promise<T>, readonly = true): Promise<T> {
    const client = await this.pool.connect();
    let begun = false;
    try {
      await client.query(readonly ? "begin isolation level repeatable read read only" : "begin");
      begun = true;
      const result = await operation(client);
      await client.query("commit");
      begun = false;
      return result;
    } catch (error) {
      if (begun) { try { await client.query("rollback"); } catch { /* keep original error */ } }
      throw error;
    } finally {
      client.release();
    }
  }
}
