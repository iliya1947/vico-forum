import type { Client } from "pg";
import { isBoundOwner } from "../app/authorization/owner";
import { AuthorizationService, validateAuthorizationText, validateAuthorizationSlug } from "./authorization-service";
import { PostgresAuthorizationRepository, AuthorizationForbiddenError, AuthorizationNotFoundError, AuthorizationRoleSlugConflictError } from "./authorization-repository";
import { PostgresAdminHistoryReader } from "./admin-history";
import { PostgresRegistrationSettingsRepository, validateRegistrationSettingsUpdate, registrationSettingsChangeNeeded } from "./registration-settings";
import { PostgresOwnerAccountLifecycleCommand, OwnerAccountLifecycleValidationError, isOwnerAccountDeactivationAccountId } from "./owner-account-lifecycle";
import { PostgresUserMeasuresRepository, UserMeasuresService, normalizeUserMeasureExpiry, validateUserMeasureTargetId,
  normalizeUserMeasureExplanation, normalizeUserMeasureRestrictions, assertUserMeasureVersionCanAdvance,
  userMeasureChangeNeeded, assertFutureUserMeasureExpiry } from "./user-measures";
import { assertUserMeasureAuthority, assertUserMeasureAdminRestrictionsAuthority, rawUserMeasurePermissions } from "./user-measure-authority";
import { createdIdReference, isValidInspectionInput } from "../app/forum-control/inspection-tool-contract";
import { canonicalJson, isRecord, isTransportUuid } from "../app/forum-control/transport-wire.server";

export const accountWriteTools = ["create_custom_role", "rename_custom_role", "delete_custom_role", "replace_role_grants",
  "assign_user_role", "set_user_permission_override", "create_measure", "change_measure", "lift_measure", "resolve_measure_appeal",
  "deactivate_account", "set_google_registration", "set_email_registration"] as const;
export type AccountWriteTool = typeof accountWriteTools[number];
export function isAccountWriteTool(value: unknown): value is AccountWriteTool {
  return accountWriteTools.some(op => op === value);
}
export function isAuthorizationWrite(op: AccountWriteTool): boolean { return accountWriteTools.indexOf(op) < 6; }

/** Match the authorization web form's requiredFormText normalization before
 * freezing an approved command. Never trim an AP-10 or lifecycle target ID:
 * those canonical inputs have their own exact identity validators. A typed
 * created-ID reference is an object, not text to normalize. */
export function normalizeAccountInspectionArguments(op: AccountWriteTool, args: Record<string, unknown>): Record<string, unknown> {
  if (!isAuthorizationWrite(op)) return args;
  const normalized = { ...args };
  for (const field of ["slug", "displayName", "roleId", "userId"]) {
    const value = normalized[field];
    if (typeof value === "string") normalized[field] = value.trim();
  }
  return normalized;
}
export interface AccountPreparation {
  readonly accountCommand: true;
  readonly revision: string;
  readonly facts: string;
}
export class AccountCommandStale extends Error {}
export class AccountCommandConflict extends Error {}
type Database = Pick<Client, "query">;
type Args = Record<string, unknown>;
export type PlannedAccountCreation = { id: string; op: "create_custom_role" | "create_measure"; args: Args };
type PreparedMeasure = { id: string; targetUserId: string; version: number; issuerFloor: number;
  expiresAt: string | null; lifted: boolean; active: boolean; restrictions: string[];
  appeals: { id: string; ordinal: number; status: string }[] };

/** Fixed, targeted raw configuration. No emails, session/credential data or
 * full user directory. The existing immutable History position is the authz
 * revision; every canonical web authz writer already advances it under mutex. */
export async function prepareAccountCommand(db: Database, actor: string, owner: unknown,
  op: AccountWriteTool, args: Args, lock = false, planned?: PlannedAccountCreation): Promise<AccountPreparation> {
  if (!isBoundOwner(actor, owner)) throw new AuthorizationForbiddenError();
  const ownerId = actor;
  // The closed transport already validates shape; repeat it for direct
  // preparation callers and reuse the native validators before any lookup.
  if (!isValidInspectionInput(op, args) || createdIdReference(op, args) ||
      canonicalJson(normalizeAccountInspectionArguments(op, args)) !== canonicalJson(args))
    throw new AccountCommandConflict("invalid-account-command");
  if (planned && (lock || !isTransportUuid(planned.id) || !isValidInspectionInput(planned.op, planned.args) ||
      (planned.op === "create_custom_role"
        ? !["rename_custom_role", "delete_custom_role", "replace_role_grants", "assign_user_role"].includes(op) || args.roleId !== planned.id
        : !["change_measure", "lift_measure"].includes(op) || args.measureId !== planned.id)))
    throw new AccountCommandConflict("invalid-created-target");
  const unavailableTarget = (initial: Error): never => {
    if (lock) throw new AccountCommandStale();
    throw initial;
  };
  const inapplicable = (code: string): never => {
    if (lock) throw new AccountCommandStale(code);
    throw new AccountCommandConflict(code);
  };
  if (isAuthorizationWrite(op)) {
    if (op === "create_custom_role") validateAuthorizationSlug(args.slug);
    if (op === "create_custom_role" || op === "rename_custom_role") validateAuthorizationText(args.displayName, "display name");
    if (args.roleId !== undefined) validateAuthorizationText(args.roleId, "role id");
    if (args.userId !== undefined) validateAuthorizationText(args.userId, "user id");
    const roleId = String(args.roleId ?? ""), userId = String(args.userId ?? "");
    const repository = new PostgresAuthorizationRepository(null, ownerId);
    const role = planned?.op === "create_custom_role" ? { id: planned.id, slug: planned.args.slug,
      displayName: planned.args.displayName, isSystem: false, grants: [] } : roleId ? (await db.query<{ value: Record<string, unknown> }>(`select jsonb_build_object(
      'id',r.id,'slug',r.slug,'displayName',r.display_name,'isSystem',r.is_system,
      'grants',coalesce((select jsonb_agg(permission_key order by permission_key) from authz_role_permissions where role_id=r.id),'[]'::jsonb)) value
      from authz_roles r where r.id=$1`, [roleId])).rows[0]?.value : null;
    if (roleId && !role) unavailableTarget(new AuthorizationNotFoundError());
    if ((op === "rename_custom_role" || op === "delete_custom_role") && role?.isSystem) unavailableTarget(new AuthorizationForbiddenError());
    // A missing selected user is target divergence, not a changed actor grant.
    if (userId && !(await db.query('select 1 from "user" where id=$1', [userId])).rowCount)
      unavailableTarget(new AuthorizationNotFoundError());
    const user = userId ? await repository.resolveUser(userId, db) : null;
    const assignments = planned?.op === "create_custom_role" ? 0 : roleId ? (await db.query<{ count: number }>(
      "select count(*)::int count from authz_user_roles where role_id=$1", [roleId])).rows[0].count : 0;
    if (op === "delete_custom_role" && assignments) unavailableTarget(new AuthorizationForbiddenError());
    const slugExists = op === "create_custom_role" && (await db.query("select 1 from authz_roles where slug=$1", [args.slug])).rowCount !== 0;
    if (slugExists) {
      if (lock) throw new AccountCommandStale("role-slug-in-use");
      throw new AuthorizationRoleSlugConflictError("role-slug-in-use");
    }
    return { accountCommand: true, revision: await new PostgresAdminHistoryReader(db).authorizationPosition(),
      facts: canonicalJson({ role, assignments, user: user && { id: userId, role: user.role, grants: user.grants,
        explicitAssignment: user.explicitAssignment, overrides: user.overrides }, slugExists }) };
  }
  if (op === "set_google_registration" || op === "set_email_registration") {
    const settings = await new PostgresRegistrationSettingsRepository(null, { client: db, admit: async () => {} }).read();
    const next = { expectedVersion: settings.version,
      googleRegistrationEnabled: op === "set_google_registration" ? args.enabled as boolean : settings.googleRegistrationEnabled,
      emailRegistrationEnabled: op === "set_email_registration" ? args.enabled as boolean : settings.emailRegistrationEnabled };
    validateRegistrationSettingsUpdate(next);
    registrationSettingsChangeNeeded(settings, next);
    return { accountCommand: true, revision: String(settings.version), facts: canonicalJson({
      googleRegistrationEnabled: settings.googleRegistrationEnabled, emailRegistrationEnabled: settings.emailRegistrationEnabled }) };
  }
  if (op === "deactivate_account" &&
      (!isOwnerAccountDeactivationAccountId(actor) || !isOwnerAccountDeactivationAccountId(args.userId)))
    throw new OwnerAccountLifecycleValidationError();
  if (op === "create_measure") validateUserMeasureTargetId(args.userId);
  if (op !== "deactivate_account") normalizeUserMeasureExplanation(op === "resolve_measure_appeal" ? args.explanation : args.reason);
  const hasConfiguration = op === "create_measure" || op === "change_measure" ||
    (op === "resolve_measure_appeal" && args.remedy === "change");
  const restrictions = hasConfiguration ? normalizeUserMeasureRestrictions(args.restrictions) : null;
  const expiresAt = hasConfiguration ? normalizeUserMeasureExpiry(args.expiresAt) : null;
  let targetId = String(args.userId ?? "");
  let measure: PreparedMeasure | null = null;
  if (op === "change_measure" || op === "lift_measure" || op === "resolve_measure_appeal") {
    measure = planned?.op === "create_measure" ? { id: planned.id, targetUserId: validateUserMeasureTargetId(planned.args.userId),
      version: 1, issuerFloor: 3, expiresAt: normalizeUserMeasureExpiry(planned.args.expiresAt),
      lifted: false, active: true, restrictions: normalizeUserMeasureRestrictions(planned.args.restrictions), appeals: [] }
      : (await db.query<{ value: PreparedMeasure }>(`select jsonb_build_object('id',m.id,'targetUserId',m.target_user_id,
      'version',m.version,'issuerFloor',m.issuer_authority_floor,'expiresAt',m.expires_at,
      'lifted',m.lifted_at is not null,'active',m.lifted_at is null and (m.expires_at is null or m.expires_at>clock_timestamp()),
      'restrictions',coalesce((select jsonb_agg(restriction_key order by restriction_key) from user_measure_restrictions where measure_id=m.id and enabled),'[]'::jsonb),
      'appeals',coalesce((select jsonb_agg(jsonb_build_object('id',id,'ordinal',ordinal,'status',status) order by ordinal)
        from user_measure_appeals where measure_id=m.id),'[]'::jsonb)) value from user_measures m where m.id=$1`, [args.measureId])).rows[0]?.value ?? null;
    if (!measure) return unavailableTarget(new AuthorizationNotFoundError());
    if (!measure.active) inapplicable("measure-not-active");
    if (planned) await assertFutureUserMeasureExpiry(db, measure.expiresAt);
    if (typeof measure.expiresAt === "string") measure.expiresAt = new Date(measure.expiresAt).toISOString();
    targetId = String(measure.targetUserId);
    if (op === "resolve_measure_appeal" && !measure.appeals.some(a => a.id === args.appealId && a.status === "pending"))
      inapplicable("measure-appeal-not-pending");
    if (op !== "resolve_measure_appeal" || args.outcome === "accepted") assertUserMeasureVersionCanAdvance(measure.version);
    if (restrictions) userMeasureChangeNeeded(measure, { restrictions, expiresAt }, op === "resolve_measure_appeal");
  }
  if (targetId === actor || isBoundOwner(targetId, owner)) throw new AuthorizationForbiddenError();
  if (lock) await db.query('select id from "user" where id=$1 for no key update', [targetId]);
  const target = (await db.query<{ value: Record<string, unknown> }>(`select jsonb_build_object('id',id,'active',deactivated_at is null,
    'updatedAt',to_char(updated_at,'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) value from "user" where id=$1`, [targetId])).rows[0]?.value;
  if (!target) return unavailableTarget(new AuthorizationNotFoundError());
  if (op === "deactivate_account") {
    if (!target.active) inapplicable("target-account-not-active");
    return { accountCommand: true, revision: "0", facts: canonicalJson({ target }) };
  }
  // AP-10 operates on a retained measure/target identity, not on the target's
  // authenticated authority. The native writer admits the active actor and
  // the current target hierarchy/measure, even for an inactive target.
  // Retain the actual account state in CAS: a later deactivation must still
  // invalidate an inspection prepared while the target was active.
  const repository = new PostgresAuthorizationRepository(null, ownerId);
  const targetAuthorization = await repository.resolveUser(targetId, db);
  const actorAuthorization = await repository.resolveUser(actor, db);
  const issuerLevel = assertUserMeasureAuthority({ actorId: actor, targetUserId: targetId, ownerUserId: ownerId,
    actorRawPermissions: rawUserMeasurePermissions(actorAuthorization), targetRawPermissions: rawUserMeasurePermissions(targetAuthorization),
    ...(measure ? { issuerAuthorityFloor: measure.issuerFloor } : {}) });
  if (restrictions) {
    assertUserMeasureAdminRestrictionsAuthority(issuerLevel, restrictions);
    await assertFutureUserMeasureExpiry(db, expiresAt);
  }
  // Submission, resolution and explicit transitions all serialize on authz mutex.
  // Versions plus exact appeal identities protect consequences even when a
  // rejected appeal leaves the native measure version unchanged.
  const position = (await db.query<{ position: string }>(`select coalesce(max(position),0)::text position from admin_history
    where action in ('measure.created','measure.changed','measure.lifted','measure.appealResolved') and context->>'targetUserId'=$1`, [targetId])).rows[0].position;
  return { accountCommand: true, revision: position, facts: canonicalJson({ target, measure,
    authorizationPosition: await new PostgresAdminHistoryReader(db).authorizationPosition(),
    targetAuthorization: { role: targetAuthorization.role, grants: targetAuthorization.grants, overrides: targetAuthorization.overrides } }) };
}

export interface AccountEffect {
  target: { kind: "role" | "user" | "measure" | "measure-appeal" | "registration-settings"; id: string };
  changed: boolean;
  version: string;
  eventId?: string;
  appealId?: string | null;
  appealOutcome?: "accepted" | "rejected" | "moot" | null;
  deactivatedAt?: string;
  retainAtLeastUntil?: string;
}

/** Invokes existing canonical writers with caller-owned transaction admission.
 * No transaction-control SQL, external IO, or alternative domain writes here. */
export async function applyAccountCommand(db: Database, actorId: string, owner: string, op: AccountWriteTool,
  args: Args, operationId: string, before: AccountPreparation, admit: () => Promise<void>): Promise<AccountEffect> {
  const transaction = { client: db, admit };
  const f = JSON.parse(before.facts) as Record<string, unknown>;
  if (isAuthorizationWrite(op)) {
    const service = new AuthorizationService(new PostgresAuthorizationRepository(null, owner, undefined, transaction));
    let id = String(args.userId ?? args.roleId ?? operationId);
    if (op === "create_custom_role") {
      await service.createCustomRole(actorId, { slug: String(args.slug), displayName: String(args.displayName) }, operationId);
    } else if (op === "rename_custom_role") await service.renameCustomRole(actorId, String(args.roleId), { displayName: String(args.displayName) });
    else if (op === "delete_custom_role") await service.deleteCustomRole(actorId, String(args.roleId));
    else if (op === "replace_role_grants") await service.replaceRoleGrants(actorId, String(args.roleId), args.permissions);
    else if (op === "assign_user_role") await service.assignUserRole(actorId, String(args.userId), String(args.roleId));
    else await service.setUserOverride(actorId, String(args.userId), args.permission, args.effect);
    const position = await new PostgresAdminHistoryReader(db).authorizationPosition();
    const changed = position !== before.revision;
    const event = changed ? (await db.query<{ id: string }>("select id from admin_history where position=$1::bigint", [position])).rows[0]?.id : undefined;
    if (changed && !event) throw new Error("Missing authorization History");
    id = op === "create_custom_role" ? operationId : id;
    return { target: { kind: args.userId ? "user" : "role", id }, changed, version: position, ...(event ? { eventId: event } : {}) };
  }
  if (op === "set_google_registration" || op === "set_email_registration") {
    const value = await new PostgresRegistrationSettingsRepository(null, transaction).update(actorId, owner, {
      expectedVersion: Number(before.revision), googleRegistrationEnabled: op === "set_google_registration" ? args.enabled as boolean : f.googleRegistrationEnabled as boolean,
      emailRegistrationEnabled: op === "set_email_registration" ? args.enabled as boolean : f.emailRegistrationEnabled as boolean });
    const changed = String(value.version) !== before.revision;
    const event = changed ? (await db.query<{ id: string }>(`select id from admin_history where action='settings.registrationChanged'
      and context->'after'->>'version'=$1 order by position desc limit 1`, [String(value.version)])).rows[0]?.id : undefined;
    if (changed && !event) throw new Error("Missing registration History");
    return { target: { kind: "registration-settings", id: "registration-settings" }, changed, version: String(value.version), ...(event ? { eventId: event } : {}) };
  }
  if (op === "deactivate_account") {
    const result = await new PostgresOwnerAccountLifecycleCommand(null, owner, transaction).deactivate({ actorId, targetId: String(args.userId), operationId });
    if (!result.changed || !result.eventId) throw new AccountCommandStale("target-account-not-active");
    return { target: { kind: "user", id: result.targetUserId }, changed: true, version: "1", eventId: result.eventId,
      deactivatedAt: result.deactivatedAt, retainAtLeastUntil: result.retainAtLeastUntil };
  }
  const service = new UserMeasuresService(new PostgresUserMeasuresRepository(null, owner, transaction));
  const measure = isRecord(f.measure) ? f.measure : undefined;
  const id = op === "create_measure" ? operationId : String(args.measureId);
  const common = { actorId, measureId: id, operationId, expectedVersion: measure?.version };
  let version: number, changed = true;
  if (op === "create_measure") version = (await service.create({ id, actorId, targetUserId: args.userId,
    reason: args.reason, restrictions: args.restrictions, expiresAt: args.expiresAt })).version;
  else if (op === "change_measure") {
    const result = await service.change({ ...common, reason: args.reason, restrictions: args.restrictions, expiresAt: args.expiresAt });
    version = result.version; changed = result.changed;
  } else if (op === "lift_measure") {
    const result = await service.lift({ ...common, reason: args.reason }); version = result.version; changed = result.changed;
  } else {
    version = (await service.resolveAppeal({ ...common, appealId: args.appealId, outcome: args.outcome, explanation: args.explanation,
      remedy: args.remedy, restrictions: args.restrictions, expiresAt: args.expiresAt })).version;
  }
  const event = changed ? (await db.query<{ id: string }>(`select id from admin_history where target_type='user-measure' and target_id=$1
    and (context->>'operationId'=$2 or ($1=$2 and action='measure.created')) order by position desc limit 1`, [id, operationId])).rows[0]?.id : undefined;
  if (changed && !event) throw new Error("Missing measure History");
  const appeals = measure?.appeals as Array<Record<string, unknown>> | undefined;
  const pending = appeals?.find(a => a.status === "pending");
  return { target: { kind: op === "resolve_measure_appeal" ? "measure-appeal" : "measure", id: op === "resolve_measure_appeal" ? String(args.appealId) : id },
    changed, version: String(version), ...(event ? { eventId: event } : {}),
    ...((op === "lift_measure" || op === "resolve_measure_appeal") ? { appealId: pending ? String(pending.id) : null,
      appealOutcome: op === "resolve_measure_appeal" ? args.outcome as "accepted" | "rejected" : pending ? "moot" : null } : {}) };
}
