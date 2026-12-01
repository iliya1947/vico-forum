import { type AccountEffect, type AccountPreparation, type AccountWriteTool, isAuthorizationWrite } from "../../db/account-command";
import { normalizeUserMeasureExpiry } from "../../db/user-measures";
import { exactKeys, isRecord, isTransportUuid, canonicalJson } from "./transport-wire.server";
import { isValidInspectionInput } from "./inspection-tool-contract";
import { authorizationReadDependency, type PreparedManifest } from "./prepared-task.server";
import type { WriteStepInput } from "./write-tool-contract";

const counter = (v: unknown): v is string => typeof v === "string" && /^(0|[1-9][0-9]{0,18})$/.test(v) && BigInt(v) <= 9223372036854775807n;
export function accountDependencies(op: AccountWriteTool, args: Record<string, unknown>, before: AccountPreparation): string[] {
  const f = JSON.parse(before.facts);
  if (isAuthorizationWrite(op)) return ["authorization", ...(args.userId ? ["account:" + args.userId] : [])];
  if (op === "set_google_registration" || op === "set_email_registration") return ["registration-settings"];
  return ["account:" + f.target.id, ...(f.measure ? ["measure:" + f.measure.id] : []),
    ...(f.targetAuthorization ? [authorizationReadDependency] : [])];
}
export function accountTarget(op: AccountWriteTool, args: Record<string, unknown>) {
  return isAuthorizationWrite(op) ? { kind: args.userId ? "user" : "role", id: String(args.userId ?? args.roleId ?? args.slug) }
    : op.startsWith("set_") ? { kind: "registration-settings", id: "registration-settings" }
    : { kind: op === "resolve_measure_appeal" ? "measure-appeal" : op === "create_measure" || op === "deactivate_account" ? "user" : "measure",
      id: String(op === "resolve_measure_appeal" ? args.appealId : args.userId ?? args.measureId) };
}
export function selectPreparedAccount(manifest: PreparedManifest, step: WriteStepInput, op: AccountWriteTool): AccountPreparation | null {
  const selected = manifest.targets[step.targetIndex]?.steps[step.stepIndex];
  if (manifest.taskId !== step.taskId || !selected || selected.op !== op || !isValidInspectionInput(op, selected.args) || selected.preconditions.length !== 3) return null;
  const fields: Record<string, unknown> = Object.create(null);
  for (const entry of selected.preconditions) {
    if (Object.hasOwn(fields, entry.name)) return null;
    fields[entry.name] = entry.value;
  }
  if (!exactKeys(fields, ["accountCommand", "revision", "facts"]) || fields.accountCommand !== true ||
      !counter(fields.revision) || typeof fields.facts !== "string" || fields.facts.length > 40000) return null;
  try {
    if (!isRecord(JSON.parse(fields.facts)) || canonicalJson(JSON.parse(fields.facts)) !== fields.facts) return null;
    const result: AccountPreparation = { accountCommand: true, revision: fields.revision, facts: fields.facts };
    const dependencies = accountDependencies(op, selected.args, result);
    if (canonicalJson(selected.target) !== canonicalJson(accountTarget(op, selected.args)) ||
        canonicalJson(selected.dependencies) !== canonicalJson(dependencies)) return null;
    return result;
  } catch { return null; }
}
export function accountReceipt(op: AccountWriteTool, value: Record<string, unknown>): AccountEffect | null {
  const role = isAuthorizationWrite(op), registration = op === "set_google_registration" || op === "set_email_registration";
  const appeal = op === "resolve_measure_appeal", lift = op === "lift_measure", deactivation = op === "deactivate_account";
  const kind = role ? (op === "assign_user_role" || op === "set_user_permission_override" ? "user" : "role")
    : registration ? "registration-settings" : deactivation ? "user" : appeal ? "measure-appeal" : "measure";
  if (!exactKeys(value.target, ["kind", "id"]) || value.target.kind !== kind || typeof value.target.id !== "string" || !value.target.id ||
      typeof value.changed !== "boolean" || !counter(value.version) ||
      (value.changed ? !isTransportUuid(value.eventId) : Object.hasOwn(value, "eventId"))) return null;
  if ((op === "create_custom_role" || op === "create_measure" || deactivation || appeal || lift) && !value.changed) return null;
  if ((op === "create_custom_role" || op === "create_measure") && !isTransportUuid(value.target.id)) return null;
  if (registration && value.target.id !== "registration-settings") return null;
  if ((appeal || lift) && (!(value.appealId === null || isTransportUuid(value.appealId)) ||
      (appeal ? value.appealId !== value.target.id || (value.appealOutcome !== "accepted" && value.appealOutcome !== "rejected")
        : value.appealOutcome !== (value.appealId === null ? null : "moot")))) return null;
  if (deactivation && (typeof value.deactivatedAt !== "string" || typeof value.retainAtLeastUntil !== "string" ||
      !Number.isFinite(Date.parse(value.deactivatedAt)) || !Number.isFinite(Date.parse(value.retainAtLeastUntil)))) return null;
  return { target: { kind, id: value.target.id }, changed: value.changed, version: value.version,
    ...(value.changed ? { eventId: value.eventId as string } : {}),
    ...((appeal || lift) ? { appealId: value.appealId as string | null, appealOutcome: value.appealOutcome as AccountEffect["appealOutcome"] } : {}),
    ...(deactivation ? { deactivatedAt: value.deactivatedAt as string, retainAtLeastUntil: value.retainAtLeastUntil as string } : {}) };
}

export interface AccountCausalEffect {
  op: AccountWriteTool;
  args: Record<string, unknown>;
  before: AccountPreparation;
  receipt: AccountEffect;
  position: string;
}

/** Apply only proven earlier effects to frozen facts. Never replace the
 * snapshot with live data to excuse an unrelated intervening web change. */
export function advanceAccountPreparation(op: AccountWriteTool, args: Record<string, unknown>, initial: AccountPreparation,
  effects: AccountCausalEffect[]): AccountPreparation | null {
  const f = JSON.parse(initial.facts);
  let revision = initial.revision;
  for (const effect of effects) {
    const { receipt: r, args: a, before } = effect;
    if (!accountReceipt(effect.op, r as unknown as Record<string, unknown>) || !counter(effect.position)) return null;
    const old = JSON.parse(before.facts);
    if (isAuthorizationWrite(effect.op)) {
      if (isAuthorizationWrite(op)) {
        if (revision !== before.revision || BigInt(r.version) < BigInt(revision) || r.changed !== (r.version !== revision)) return null;
        revision = r.version;
        if (effect.op === "create_custom_role" && op === "create_custom_role" && a.slug === args.slug) return null;
        if (effect.op === "delete_custom_role" && (f.role?.id === a.roleId || f.user?.role.id === a.roleId)) return null;
        const roles = [f.role, f.user?.role];
        for (const role of roles) {
          if (!role || role.id !== a.roleId) continue;
          if (effect.op === "rename_custom_role") role.displayName = a.displayName;
        }
        if (effect.op === "replace_role_grants") {
          if (f.role?.id === a.roleId) f.role.grants = [...a.permissions as string[]].sort();
          if (f.user?.role.id === a.roleId) f.user.grants = [...a.permissions as string[]].sort();
        }
        if (effect.op === "assign_user_role") {
          if (f.user?.id === a.userId) {
            if (!old.role) return null;
            f.user.role = { id: old.role.id, slug: old.role.slug, displayName: old.role.displayName, isSystem: old.role.isSystem };
            f.user.grants = old.role.grants; f.user.explicitAssignment = true;
          }
          if (f.role) {
            if (old.user?.explicitAssignment && old.user.role.id === f.role.id) f.assignments--;
            if (f.role.id === a.roleId) f.assignments++;
          }
        }
        if (effect.op === "set_user_permission_override" && f.user?.id === a.userId) {
          if (a.effect === null) delete f.user.overrides[String(a.permission)];
          else f.user.overrides[String(a.permission)] = a.effect;
        }
      } else if (f.targetAuthorization) {
        if (f.authorizationPosition !== before.revision) return null;
        f.authorizationPosition = r.version;
        if (effect.op === "delete_custom_role" && f.targetAuthorization.role.id === a.roleId) return null;
        if (effect.op === "rename_custom_role" && f.targetAuthorization.role.id === a.roleId) f.targetAuthorization.role.displayName = a.displayName;
        if (effect.op === "replace_role_grants" && f.targetAuthorization.role.id === a.roleId) f.targetAuthorization.grants = [...a.permissions as string[]].sort();
        if (effect.op === "assign_user_role" && f.target.id === a.userId) {
          if (!old.role) return null;
          f.targetAuthorization.role = { id: old.role.id, slug: old.role.slug, displayName: old.role.displayName, isSystem: old.role.isSystem };
          f.targetAuthorization.grants = old.role.grants;
        }
        if (effect.op === "set_user_permission_override" && f.target.id === a.userId) {
          if (a.effect === null) delete f.targetAuthorization.overrides[String(a.permission)];
          else f.targetAuthorization.overrides[String(a.permission)] = a.effect;
        }
      }
      continue;
    }
    const registration = op === "set_google_registration" || op === "set_email_registration";
    if (effect.op === "set_google_registration" || effect.op === "set_email_registration") {
      if (!registration) continue;
      if (revision !== before.revision || r.version !== String(BigInt(revision) + (r.changed ? 1n : 0n))) return null;
      f[effect.op === "set_google_registration" ? "googleRegistrationEnabled" : "emailRegistrationEnabled"] = a.enabled;
      revision = r.version; continue;
    }
    if (effect.op === "deactivate_account") {
      if (f.target?.id === a.userId) return null;
      continue;
    }
    if (op === "deactivate_account" || !f.target || f.target.id !== old.target?.id) continue;
    if (revision !== before.revision || (r.changed ? BigInt(effect.position) <= BigInt(revision) : effect.position !== revision)) return null;
    revision = effect.position;
    if (!f.measure || f.measure.id !== old.measure?.id) continue;
    if (canonicalJson(f.measure) !== canonicalJson(old.measure)) return null;
    if (effect.op === "lift_measure" || (effect.op === "resolve_measure_appeal" && a.remedy === "lift")) return null;
    if (effect.op === "change_measure" || (effect.op === "resolve_measure_appeal" && a.remedy === "change")) {
      f.measure.restrictions = [...a.restrictions as string[]].sort();
      f.measure.expiresAt = normalizeUserMeasureExpiry(a.expiresAt);
    }
    f.measure.version = Number(r.version);
    // Owner rank is the canonical issuer floor for actual transitions.
    if (r.changed && Number(r.version) !== Number(old.measure.version)) f.measure.issuerFloor = 3;
    if (effect.op === "resolve_measure_appeal") {
      const appeal = f.measure.appeals.find((entry: Record<string, unknown>) => entry.id === a.appealId);
      if (!appeal || appeal.status !== "pending") return null;
      appeal.status = a.outcome;
    }
  }
  return { accountCommand: true, revision, facts: canonicalJson(f) };
}

export function verifyAccountEffect(op: AccountWriteTool, args: Record<string, unknown>, before: AccountPreparation,
  receipt: AccountEffect, operationId: string): boolean {
  const f = JSON.parse(before.facts);
  const expectedId = op === "create_custom_role" || op === "create_measure" ? operationId
    : op === "resolve_measure_appeal" ? args.appealId : args.userId ?? args.roleId ?? args.measureId ?? "registration-settings";
  if (receipt.target.id !== expectedId) return false;
  if (isAuthorizationWrite(op)) {
    const changed = op === "rename_custom_role" ? f.role.displayName !== args.displayName
      : op === "replace_role_grants" ? canonicalJson(f.role.grants) !== canonicalJson([...args.permissions as string[]].sort())
      : op === "assign_user_role" ? !f.user.explicitAssignment || f.user.role.id !== args.roleId
      : op === "set_user_permission_override" ? (f.user.overrides[String(args.permission)] ?? null) !== args.effect : true;
    return receipt.changed === changed && (changed ? BigInt(receipt.version) > BigInt(before.revision) : receipt.version === before.revision);
  }
  if (op === "deactivate_account") return receipt.changed && receipt.version === "1";
  if (op === "set_google_registration" || op === "set_email_registration") {
    const changed = f[op === "set_google_registration" ? "googleRegistrationEnabled" : "emailRegistrationEnabled"] !== args.enabled;
    return receipt.changed === changed && receipt.version === String(BigInt(before.revision) + (changed ? 1n : 0n));
  }
  if (op === "create_measure") return receipt.changed && receipt.version === "1";
  const changed = op !== "change_measure" || canonicalJson(f.measure.restrictions) !== canonicalJson([...args.restrictions as string[]].sort()) ||
    f.measure.expiresAt !== normalizeUserMeasureExpiry(args.expiresAt);
  const versionChanged = op === "resolve_measure_appeal" ? args.outcome === "accepted" : changed;
  const pending = f.measure.appeals.find((entry: Record<string, unknown>) => entry.status === "pending");
  return receipt.changed === changed && receipt.version === String(f.measure.version + (versionChanged ? 1 : 0)) &&
    (!(op === "lift_measure" || op === "resolve_measure_appeal") ||
      (receipt.appealId === (pending?.id ?? null) && receipt.appealOutcome === (op === "resolve_measure_appeal" ? args.outcome : pending ? "moot" : null)));
}
