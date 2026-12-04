import type { Pool } from "pg";
import { ADMIN_MONITOR_SCOPES_SQL,TASK_FACT_MONITOR_SCOPES_SQL } from "./owner-monitor-catalog";
import { ADMIN_STRUCTURE_HISTORY_VALUES_SQL } from "./owner-structure-history";
import { NATIVE_HISTORY_ORIGINS, nativeHistoryBranches, HISTORY_COLUMNS, readNativeHistoryCoverage, type NativeHistoryOrigin, type OwnerSourceCoverage } from "./owner-native-history";
import { ACCOUNT_HISTORY_SELECT_SQL } from "./owner-account-history";
import type { OwnerHistoryEntry, OwnerHistoryMonitor, OwnerHistoryOrigin,
  OwnerHistoryPayload } from "./owner-sa02-history";

/** Fixed target-specific projection of only sources with persisted person attribution. */
export type OwnerUserHistoryOrigin =
  Extract<OwnerHistoryOrigin, "auth-event" | "account-event" | "admin-history" | "attachment-evidence" | "attempt-pattern" | "operational-event"> | NativeHistoryOrigin;
export interface OwnerUserHistoryPage {
  readonly entries: readonly OwnerHistoryEntry[];
  readonly next: string | null;
  readonly coverage?: readonly OwnerSourceCoverage[];
}
export interface OwnerUserHistoryReader {
  readHistory(targetId: string, before?: string): Promise<OwnerUserHistoryPage>;
}
export class InvalidOwnerUserHistoryCursorError extends Error {
  constructor() {
    super("Invalid Owner user history cursor");
    this.name = "InvalidOwnerUserHistoryCursorError";
  }
}

const RESOURCE = "profile-history";
const ORIGINS: readonly string[] = ["auth-event", "account-event", "admin-history", "attachment-evidence", "attempt-pattern", "operational-event", ...NATIVE_HISTORY_ORIGINS];
const PAGE_SIZE = 25;
const EXACT = /^([1-9][0-9]{3})-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])T([01][0-9]|2[0-3]):([0-5][0-9]):([0-5][0-9])\.([0-9]{6})Z$/;
type Cursor = {
  v: 1; resource: typeof RESOURCE; targetId: string;
  at: string; origin: OwnerUserHistoryOrigin; id: string;
};
type Row = {
  origin: OwnerUserHistoryOrigin; source_id: string; exact_at: string;
  exact_recorded_at: string | null; scopes: OwnerHistoryMonitor[];
  kind: string; source: string; quality: string | null; details: OwnerHistoryPayload;
};
function safeId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 200 &&
    ![...value].some(char => { const cp = char.codePointAt(0) ?? 0; return cp < 32 || cp === 127; });
}
function exactTime(value: unknown): value is string {
  if (typeof value !== "string" || !EXACT.test(value)) return false;
  const millis = value.slice(0, 23) + "Z";
  const parsed = new Date(millis);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString() === millis;
}
function base64url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeBase64url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(
    atob(padded), char => char.charCodeAt(0)));
}
function validCursor(value: unknown, targetId: string): value is Cursor {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const c = value as Record<string, unknown>;
  return Object.keys(c).sort().join(",") === "at,id,origin,resource,targetId,v" &&
    c.v === 1 && c.resource === RESOURCE && c.targetId === targetId &&
    exactTime(c.at) && typeof c.origin === "string" && ORIGINS.includes(c.origin) &&
    safeId(c.id);
}
export function parseOwnerUserHistoryCursor(before: string | undefined, targetId: string): Cursor | null {
  if (before === undefined) return null;
  if (!safeId(targetId) || typeof before !== "string" || before.length < 4 ||
      before.length > 3500 || !before.startsWith("v1.") ||
      !/^[A-Za-z0-9_-]+$/.test(before.slice(3))) throw new InvalidOwnerUserHistoryCursorError();
  try {
    const text = decodeBase64url(before.slice(3));
    if (new TextEncoder().encode(text).length > 2400 ||
        base64url(text) !== before.slice(3)) throw new Error("Noncanonical/oversized cursor");
    const value: unknown = JSON.parse(text);
    if (!validCursor(value, targetId)) throw new Error("Invalid cursor shape");
    return value;
  } catch {
    throw new InvalidOwnerUserHistoryCursorError();
  }
}
function encodeCursor(row: Row, targetId: string): string {
  if (!safeId(targetId) || !safeId(row.source_id) ||
      !exactTime(row.exact_at) || !ORIGINS.includes(row.origin)) {
    throw new Error("Owner user History source identity invariant failed");
  }
  const cursor: Cursor = { v: 1, resource: RESOURCE, targetId,
    at: row.exact_at, origin: row.origin, id: row.source_id };
  return "v1." + base64url(JSON.stringify(cursor));
}
function project(row: Row): OwnerHistoryEntry {
  if (!ORIGINS.includes(row.origin) || !safeId(row.source_id) ||
      !exactTime(row.exact_at) || (row.exact_recorded_at !== null &&
      !exactTime(row.exact_recorded_at)) ||
      !Array.isArray(row.scopes) || !row.details ||
      typeof row.details !== "object" || Array.isArray(row.details)) {
    throw new Error("Owner user History source projection invariant failed");
  }
  return { origin: row.origin, id: row.source_id,
    occurredAt: row.exact_at, recordedAt: row.exact_recorded_at,
    monitorKeys: row.scopes, kind: row.kind, source: row.source,
    quality: row.quality, values: row.details };
}

/**
 * Source relations are filtered by authoritative target identity before the SQL LIMIT.
 * An actor==subject native row occurs only once within its source; source identity is
 * preserved, and unattributed global observations/gap slots never join a person.
 */
const LEGACY_PERSON_SQL = [
  "select 'auth-event'::text origin,e.id::text source_id,e.occurred_at at,",
  " e.recorded_at recorded_at, case e.kind",
  " when 'account.created' then ARRAY['accounts.users','integrations.authentication']::text[]",
  " when 'auth.methodLinked' then ARRAY['accounts.methods','security.auth','integrations.authentication']::text[]",
  " when 'auth.passwordChanged' then ARRAY['accounts.methods','security.auth','integrations.authentication']::text[]",
  " when 'auth.emailChanged' then ARRAY['accounts.users','security.auth','integrations.authentication']::text[]",
  " when 'auth.methodUnlinked' then ARRAY['accounts.methods','security.auth','integrations.authentication']::text[]",
  " when 'auth.emailVerified' then ARRAY['accounts.users','security.auth','integrations.authentication']::text[]",
  " when 'auth.sessionCreated' then ARRAY['accounts.sessions','security.auth','integrations.authentication']::text[]",
  " when 'auth.sessionDeleted' then ARRAY['accounts.sessions','security.auth','integrations.authentication']::text[]",
  " else ARRAY[]::text[] end scopes,",
  " e.kind,e.source,null::text quality,",
  " e.payload || jsonb_build_object(",
  " 'actorUserId',e.actor_user_id,'targetUserId',e.target_user_id,",
  " 'entityType',e.entity_type,'entityId',e.entity_id) details",
  " from owner_events e where e.source='auth' and e.kind in",
  " ('account.created','auth.methodLinked','auth.passwordChanged',",
  " 'auth.sessionCreated','auth.sessionDeleted','auth.emailVerified','auth.emailChanged','auth.methodUnlinked')",
  " and (e.actor_user_id=$1 or e.target_user_id=$1)",
  "union all",
  ACCOUNT_HISTORY_SELECT_SQL,
  " and (e.actor_user_id=$1 or e.target_user_id=$1)",
  "union all",
  "select 'attempt-pattern'::text,p.id::text,p.admitted_at,p.admitted_at,",
  " case when p.surface='auth' and p.operation in ('registration-admission','registration-challenge')",
  " then ARRAY['security.auth','accounts.registration','integrations.authentication']::text[]",
  " when p.surface='auth' then ARRAY['security.auth','integrations.authentication']::text[]",
  " else ARRAY['security.access']::text[] end,",
  " 'attempt.coalesced'::text,p.surface::text,'coalesced'::text,",
  " jsonb_build_object(",
  " 'recordingEpochStart',to_char(p.recording_epoch_start at time zone 'UTC',",
  " 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"'),",
  " 'actorUserId',p.actor_user_id,'networkIp',host(p.network_ip),",
  " 'networkQuality',p.network_quality,'operation',p.operation,'outcome',p.outcome,",
  " 'httpStatus',p.http_status,'directCode',p.direct_code,",
  " 'firstOccurredAt',to_char(p.first_occurred_at at time zone 'UTC',",
  " 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"'),",
  " 'lastOccurredAt',to_char(p.last_occurred_at at time zone 'UTC',",
  " 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"'),",
  " 'count',p.count::text,'saturated',p.saturated_count)",
  " from owner_attempt_patterns p where p.actor_user_id=$1",
  "union all",
  "select 'attachment-evidence'::text,f.id::text,f.created_at,f.created_at,",
  " ARRAY['security.attachments','files.assets']::text[],'attachment.securityEvidence'::text,",
  " 'forum_attachment_security_events'::text,null::text,",
  " jsonb_build_object('uploadId',f.upload_id,'uploadedByUserId',f.uploaded_by_user_id,",
  " 'detectedType',f.detected_type,'reason',f.reason,'declaredByteSize',f.declared_byte_size)",
  " from forum_attachment_security_events f where f.uploaded_by_user_id=$1",
  "union all",
  "select 'operational-event'::text,e.id::text,e.occurred_at,e.recorded_at,"+TASK_FACT_MONITOR_SCOPES_SQL+",",
  "e.kind,e.source,'best-effort'::text,e.payload||jsonb_build_object(case when e.kind='task.reconciliationPass' then 'runId' else 'taskId' end,e.entity_id,'actorUserId',e.actor_user_id)",
  "from owner_events e where e.source='operation' and e.monitor_key='background.translation' and e.kind like 'task.%' and e.actor_user_id=$1",
  "union all",
  "select 'operational-event'::text,e.id::text,e.occurred_at,e.recorded_at,ARRAY['files.assets','files.operations']::text[],",
  "e.kind,e.source,'best-effort'::text,e.payload||jsonb_build_object(case when e.kind='file.referencesChanged' then 'operationId' else 'attachmentId' end,e.entity_id,'actorUserId',e.actor_user_id)",
  "from owner_events e where e.source='operation' and e.monitor_key in ('files.assets','files.operations') and e.kind in ('file.accepted','file.published','file.unpublished','file.referencesChanged') and e.actor_user_id=$1",
  "union all",
  "select 'admin-history'::text,a.id::text,a.occurred_at,a.occurred_at,",
  ADMIN_MONITOR_SCOPES_SQL+",",
  " a.action,'admin_history'::text,null::text,",
  " jsonb_build_object('actorUserId',a.actor_id,'targetType',a.target_type,'targetId',a.target_id) ||",
  " case when a.action='settings.registrationChanged' then jsonb_build_object(",
  " 'beforeGoogleEnabled',case when jsonb_typeof(a.context#>'{before,googleRegistrationEnabled}')='boolean'",
  " then (a.context#>>'{before,googleRegistrationEnabled}')::boolean end,",
  " 'afterGoogleEnabled',case when jsonb_typeof(a.context#>'{after,googleRegistrationEnabled}')='boolean'",
  " then (a.context#>>'{after,googleRegistrationEnabled}')::boolean end,",
  " 'beforeEmailEnabled',case when jsonb_typeof(a.context#>'{before,emailRegistrationEnabled}')='boolean'",
  " then (a.context#>>'{before,emailRegistrationEnabled}')::boolean end,",
  " 'afterEmailEnabled',case when jsonb_typeof(a.context#>'{after,emailRegistrationEnabled}')='boolean'",
  " then (a.context#>>'{after,emailRegistrationEnabled}')::boolean end,",
  " 'beforeVersion',case when jsonb_typeof(a.context#>'{before,version}')='number'",
  " then left(a.context#>>'{before,version}',16) end,",
  " 'afterVersion',case when jsonb_typeof(a.context#>'{after,version}')='number'",
  " then left(a.context#>>'{after,version}',16) end",
  " ) else '{}'::jsonb end ||"+ADMIN_STRUCTURE_HISTORY_VALUES_SQL,
  " from admin_history a where a.actor_id=$1",
  " or (a.target_type='user' and a.target_id=$1)",
  " or (a.target_type='user-measure' and exists (",
  " select 1 from user_measures m where m.target_user_id=$1 and m.id::text=a.target_id))",
].join("\n");
function personTimelineSql(){
  const cursor="($2::timestamptz is null or (at,origin,source_id)<($2::timestamptz,$3::text,$4::text))";
  const branches=LEGACY_PERSON_SQL.split("\nunion all\n");
  const admin=branches.pop()!;const marker=" from admin_history a where";
  const select=admin.slice(0,admin.indexOf(marker));
  branches.push(select+" from admin_history a where a.actor_id=$1",select+" from admin_history a where a.target_type='user' and a.target_id=$1");
  const legacy=branches.map(sql=>`(select ${HISTORY_COLUMNS} from (${sql}) facts(${HISTORY_COLUMNS}) where ${cursor} order by at desc nulls last,origin desc nulls last,source_id desc nulls last limit $5)`);
  const measureFact=select+" from admin_history a where a.target_type='user-measure' and a.target_id=parents.id::text";
  legacy.push(`(select ${HISTORY_COLUMNS.split(',').map(c=>"f."+c).join(',')} from user_measures parents cross join lateral (select ${HISTORY_COLUMNS} from (${measureFact}) facts(${HISTORY_COLUMNS}) where ${cursor} order by at desc nulls last,origin desc nulls last,source_id desc nulls last limit $5) f where parents.target_user_id=$1 order by f.at desc nulls last,f.origin desc nulls last,f.source_id desc nulls last limit $5)`);
  const native=nativeHistoryBranches({person:"$1",at:"$2",origin:"$3",id:"$4",limit:"$5"});
  return `with candidates as (${[...legacy,...native].join(" union all ")}), unique_facts as (select distinct on(origin,source_id) ${HISTORY_COLUMNS} from candidates order by origin,source_id)
    select origin,source_id,to_char(at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') exact_at,to_char(recorded_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') exact_recorded_at,scopes,kind,source,quality,details from unique_facts order by at desc nulls last,origin desc nulls last,source_id desc nulls last limit $5`;
}
const TARGET_TIMELINE_SQL=personTimelineSql();

export class PostgresOwnerUserHistory implements OwnerUserHistoryReader {
  constructor(private readonly database: Pick<Pool, "query">) {}
  async readCoverage(targetId: string): Promise<readonly OwnerSourceCoverage[]> {
    if (!safeId(targetId)) throw new Error("Invalid trusted Owner target ID");
    return readNativeHistoryCoverage(this.database, targetId);
  }
  async readHistory(targetId: string, before?: string): Promise<OwnerUserHistoryPage> {
    if (!safeId(targetId)) throw new Error("Invalid trusted Owner target ID");
    const cursor = parseOwnerUserHistoryCursor(before, targetId);
    const result = await this.database.query<Row>(TARGET_TIMELINE_SQL,[
      targetId, cursor?.at ?? null, cursor?.origin ?? null, cursor?.id ?? null, PAGE_SIZE + 1,
    ]);
    const rows = result.rows.slice(0, PAGE_SIZE);
    const entries = rows.map(project);
    const last = rows.at(-1);
    return { entries,
      next: result.rows.length > PAGE_SIZE && last ? encodeCursor(last, targetId) : null,
      coverage: await this.readCoverage(targetId) };
  }
}
