import type { Pool, PoolClient } from "pg";
import type { PermissionKey } from "../app/authorization/catalog";
import type { UserMeasureRestrictionId } from "../app/admin/user-measure-restrictions";

export interface HistoryRole { id: string; slug: string; name: string }
type RoleTarget = { targetType: "role"; targetId: string; targetLabel: string };
type UserTarget = { targetType: "user"; targetId: string; targetLabel: string };
export type AuthorizationHistoryChange =
  | (RoleTarget & { action: "role.created" | "role.deleted"; context: { slug: string } })
  | (RoleTarget & { action: "role.renamed"; context: { before: string; after: string; slug: string } })
  | (RoleTarget & { action: "role.grantsChanged"; context: { added: PermissionKey[]; removed: PermissionKey[]; slug: string } })
  | (UserTarget & { action: "user.roleAssigned"; context: { before: HistoryRole | null; after: HistoryRole } })
  | (UserTarget & { action: "user.overrideChanged"; context: { permission: PermissionKey; before: "allow" | "deny" | null; after: "allow" | "deny" | null } });
type TopicTarget = { targetType: "topic"; targetId: string; targetLabel: string; reason?: string | null };
export type HelpSignalHistoryEffect =
  | { action: "help.needsDetailsChanged"; context: { before: false; after: true } }
  | { action: "help.solutionModerationChanged"; context: { postId: string; before: string | null; after: string } }
  | { action: "help.duplicateConfirmed"; context: { relationshipId: string; originalTopicId: string } };
export interface VisibilityHistoryContext {
  topicId: string; before: boolean; after: boolean;
  previousVersion: number; version: number; observedRevisionId: string;
}
export type VisibilityHistoryChange =
  | (TopicTarget & { action: "topic.hidden" | "topic.restored"; reason: string; context: VisibilityHistoryContext })
  | { targetType: "post"; targetId: string; targetLabel: string; reason: string;
      action: "post.hidden" | "post.restored"; context: VisibilityHistoryContext & { postId: string } };
/** Visibility event labels use neutral target identity, never hidden title/body. */
export function visibilityHistoryLabel(kind: "topic" | "post", id: string): string {
  return historyLabel(kind + ":" + id);
}
export type ForumHistoryChange =
  | (TopicTarget & { action: "help.signalReviewed"; context: { signalId: string; kind: string; resolution: "accepted" | "rejected" | "superseded"; effect?: HelpSignalHistoryEffect } })
  | (TopicTarget & { action: "topic.pinned" | "topic.unpinned" | "topic.solved"; context: { before: boolean; after: boolean } })
  | (TopicTarget & { action: "topic.closed" | "topic.reopened"; context: { before: boolean; after: boolean; previousVersion: number; version: number } })
  | (TopicTarget & { action: "topic.bestAnswerChanged"; context: { before: string | null; after: string } })
  | (TopicTarget & { action: "help.solutionModerationChanged"; context: { postId: string; before: string | null; after: string | null; viaSignalId?: string } })
  | (TopicTarget & { action: "help.duplicateConfirmed"; context: { relationshipId: string; originalTopicId: string; viaSignalId?: string } })
  | (TopicTarget & { action: "help.duplicateRemoved"; context: { relationshipId: string; originalTopicId: string; resolvedAppeal?: { id: string; outcome: "accepted" } } })
  | (TopicTarget & { action: "help.duplicateAppealResolved"; context: { relationshipId: string; appealId: string; resolution: "accepted" | "rejected"; originalTopicId: string } })
  | (TopicTarget & { action: "topic.sourceLocaleCorrected"; context: { before: string; after: string; previousRevisionId: string; revisionId: string } })
  | { targetType: "post"; targetId: string; targetLabel: string; reason?: string | null; action: "post.sourceLocaleCorrected"; context: { topicId: string; before: string; after: string; previousRevisionId: string; revisionId: string } };
export interface UserMeasureHistoryState {
  version: number;
  restrictions: UserMeasureRestrictionId[];
  expiresAt: string | null;
  lifted: boolean;
}
export type UserMeasureHistoryChange = {
  action: "measure.created" | "measure.changed" | "measure.lifted" | "measure.appealResolved";
  targetType: "user-measure"; targetId: string; targetLabel: string; reason: string;
  context: {
    targetUserId: string; operationId?: string; fingerprint?: string;
    before: UserMeasureHistoryState | null; after: UserMeasureHistoryState;
    appealId?: string; outcome?: "accepted" | "rejected"; remedy?: "change" | "lift";
  };
};
export type RegistrationSettingsHistoryChange = {
  action: "settings.registrationChanged";
  targetType: "forum-settings"; targetId: "registration"; targetLabel: string;
  context: {
    before: { googleRegistrationEnabled: boolean; emailRegistrationEnabled: boolean; version: number };
    after: { googleRegistrationEnabled: boolean; emailRegistrationEnabled: boolean; version: number };
  };
};
/** Bigint positions and versions cross JSON/History boundaries as canonical decimal strings. */
export interface StructureHistoryVersion { previousVersion: string; version: string }
export interface CategoryHistoryState { name: string; sortPosition: string }
export interface SectionHistoryState extends CategoryHistoryState { categoryId: string }
export interface TopicLocationHistoryState {
  categoryId: string; categoryName: string; sectionId: string; sectionName: string;
}
type CategoryTarget = { targetType: "category"; targetId: string; targetLabel: string };
type SectionTarget = { targetType: "section"; targetId: string; targetLabel: string };
/** Foundation only. Domain commands append these in their own transactions in later stages.
 * Names/labels are bounded by the producer; topic moves never contain topic source or authors. */
export type StructureHistoryChange =
  | (CategoryTarget & { action: "category.created"; context: StructureHistoryVersion & { before: null; after: CategoryHistoryState } })
  | (CategoryTarget & { action: "category.renamed"; context: StructureHistoryVersion & { before: CategoryHistoryState; after: CategoryHistoryState } })
  | (CategoryTarget & { action: "category.reordered"; context: StructureHistoryVersion & {
      before: CategoryHistoryState; after: CategoryHistoryState; neighborId: string;
      neighborBeforePosition: string; neighborAfterPosition: string;
    } })
  | (SectionTarget & { action: "section.created"; context: StructureHistoryVersion & { before: null; after: SectionHistoryState } })
  | (SectionTarget & { action: "section.renamed" | "section.moved"; context: StructureHistoryVersion & { before: SectionHistoryState; after: SectionHistoryState } })
  | (SectionTarget & { action: "section.reordered"; context: StructureHistoryVersion & {
      before: SectionHistoryState; after: SectionHistoryState; neighborId: string;
      neighborBeforePosition: string; neighborAfterPosition: string;
    } })
  | ({ targetType: "topic"; targetId: string; targetLabel: string } & {
      action: "topic.moved"; context: StructureHistoryVersion & { before: TopicLocationHistoryState; after: TopicLocationHistoryState };
    });
export type AdminHistoryChange = AuthorizationHistoryChange | ForumHistoryChange | VisibilityHistoryChange | UserMeasureHistoryChange | RegistrationSettingsHistoryChange | StructureHistoryChange;
// Database-scoped transaction advisory lock shared by the actual pg/Drizzle producers.
export const ADMIN_HISTORY_ORDER_LOCK_SQL = "select pg_advisory_xact_lock(1447641935, 1)";
export interface AdminHistoryEvent {
  id: string; at: string; actorId: string; actorLabel: string; change: AdminHistoryChange; reason?: string | null;
}
export interface HistoryCursor { position: string }
export interface AdminHistoryPage { events: AdminHistoryEvent[]; next: HistoryCursor | null }
export interface AdminHistoryReader { read(cursor?: HistoryCursor, limit?: number): Promise<AdminHistoryPage> }
export function historyLabel(value: string): string { return Array.from(value).slice(0, 200).join(""); }

/** The caller owns the authoritative mutation transaction; never opens a separate connection. */
export async function appendAuthorizationHistory(client: Pick<PoolClient, "query">, actorId: string, change: AuthorizationHistoryChange) {
  await client.query(ADMIN_HISTORY_ORDER_LOCK_SQL);
  const result = await client.query(`insert into admin_history (id, actor_id, actor_label, action, target_type, target_id, target_label, context)
    select $1, u.id, left(u.name, 200), $3, $4, $5, $6, $7::jsonb from "user" u where u.id = $2`,
  [crypto.randomUUID(), actorId, change.action, change.targetType, change.targetId, historyLabel(change.targetLabel), JSON.stringify(change.context)]);
  if (result.rowCount !== 1) throw new Error("History actor no longer exists");
}

/** AP-10 transactional History producer; called after all domain writes under the same client. */
export async function appendUserMeasureHistory(
  client: Pick<PoolClient, "query">, actorId: string, change: UserMeasureHistoryChange,
): Promise<void> {
  await client.query(ADMIN_HISTORY_ORDER_LOCK_SQL);
  const result = await client.query(`insert into admin_history
      (id,actor_id,actor_label,action,target_type,target_id,target_label,context,reason)
    select $1,u.id,left(u.name,200),$3,$4,$5,$6,$7::jsonb,$8
      from "user" u where u.id=$2`,
    [crypto.randomUUID(), actorId, change.action, change.targetType, change.targetId,
      historyLabel(change.targetLabel), JSON.stringify(change.context), change.reason]);
  if (result.rowCount !== 1) throw new Error("History actor no longer exists");
}

/** SET-02 registration-policy mutation history; the caller owns the row lock and transaction. */
export async function appendRegistrationSettingsHistory(
  client: Pick<PoolClient, "query">, actorId: string, change: RegistrationSettingsHistoryChange,
): Promise<void> {
  await client.query(ADMIN_HISTORY_ORDER_LOCK_SQL);
  const result = await client.query(`insert into admin_history
    (id, actor_id, actor_label, action, target_type, target_id, target_label, context)
    select $1, u.id, left(u.name, 200), $3, $4, $5, $6, $7::jsonb
    from "user" u where u.id = $2`,
    [crypto.randomUUID(), actorId, change.action, change.targetType, change.targetId,
      historyLabel(change.targetLabel), JSON.stringify(change.context)]);
  if (result.rowCount !== 1) throw new Error("History actor no longer exists");
}

/** Structural commands append last in the same transaction; never reads topic source. */
export async function appendStructureHistory(
  client: Pick<PoolClient, "query">, actorId: string, change: StructureHistoryChange,
): Promise<string> {
  const label = change.action === "topic.moved"
    ? visibilityHistoryLabel("topic", change.targetId) : historyLabel(change.targetLabel);
  await client.query(ADMIN_HISTORY_ORDER_LOCK_SQL);
  const id = crypto.randomUUID();
  const result = await client.query(`insert into admin_history
    (id,actor_id,actor_label,action,target_type,target_id,target_label,context)
    select $1,u.id,left(u.name,200),$3,$4,$5,$6,$7::jsonb from "user" u where u.id=$2`,
    [id, actorId, change.action, change.targetType, change.targetId,
      label, JSON.stringify(change.context)]);
  if (result.rowCount !== 1) throw new Error("History actor no longer exists");
  return id;
}

export class PostgresAdminHistoryReader implements AdminHistoryReader {
  constructor(private readonly database: Pick<Pool, "query">) {}
  /** Existing authorization writers append their events atomically while
   * serialized by the authorization mutex. This position catches A→B→A
   * changes without assuming the current role values alone identify a version. */
  async authorizationPosition(): Promise<string> {
    const result = await this.database.query<{ position: string }>(
      "select coalesce(max(position),0)::text as position from admin_history " +
      "where action in ('role.created','role.renamed','role.deleted','role.grantsChanged','user.roleAssigned','user.overrideChanged')");
    return result.rows[0].position;
  }

  async read(cursor?: HistoryCursor, limit = 25): Promise<AdminHistoryPage> {
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error("Invalid history page size");
    const result = await this.database.query<{
      position: string; id: string; occurred_at: Date; actor_id: string; actor_label: string;
      action: AdminHistoryChange["action"]; target_type: AdminHistoryChange["targetType"]; target_id: string; target_label: string;
      context: AdminHistoryChange["context"]; reason: string | null;
    }>(`select position, id, occurred_at, actor_id, actor_label, action, target_type, target_id, target_label, context, reason
      from admin_history where ($1::bigint is null or position < $1::bigint)
      order by position desc nulls last limit $2`, [cursor?.position ?? null, limit + 1]);
    const rows = result.rows.slice(0, limit);
    const events = rows.map(row => ({
      id: row.id, at: row.occurred_at.toISOString(), actorId: row.actor_id, actorLabel: row.actor_label, reason: row.reason,
      change: { action: row.action, targetType: row.target_type, targetId: row.target_id, targetLabel: row.target_label, context: row.context } as AdminHistoryChange,
    }));
    const last = rows.at(-1);
    return { events, next: result.rows.length > limit && last ? { position: last.position } : null };
  }
}
