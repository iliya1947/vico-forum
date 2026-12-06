import { type AccountEffect, type AccountPreparation, type AccountWriteTool, isAuthorizationWrite, normalizeAccountInspectionArguments } from "../../db/account-command";
import { normalizeUserMeasureExpiry, normalizeUserMeasureRestrictions, userMeasureChangeNeeded } from "../../db/user-measures";
import { exactKeys, isRecord, isTransportUuid, canonicalJson } from "./transport-wire.server";
import { createdIdReference, isValidInspectionInput } from "./inspection-tool-contract";
import { authorizationReadDependency, type PreparedManifest, type PreparedStep, type TaskCondition } from "./prepared-task.server";
import { attemptedTargetKind, type WriteStepInput } from "./write-tool-contract";

const counter = (v: unknown): v is string => typeof v === "string" && /^(0|[1-9][0-9]{0,18})$/.test(v) && BigInt(v) <= 9223372036854775807n;
export function accountDependencies(op: AccountWriteTool, args: Record<string, unknown>, before: AccountPreparation): string[] {
  const f = JSON.parse(before.facts);
  if (isAuthorizationWrite(op)) return ["authorization", ...(args.userId ? ["account:" + args.userId] : [])];
  if (op === "set_google_registration" || op === "set_email_registration") return ["registration-settings"];
  return ["account:" + f.target.id, ...(f.measure ? ["measure:" + f.measure.id] : []),
    ...(f.targetAuthorization ? [authorizationReadDependency] : [])];
}
export function accountTarget(op: AccountWriteTool, args: Record<string, unknown>) {
  if (op === "create_custom_role") return { kind: attemptedTargetKind(op), id: String(args.slug) };
  if (op === "create_measure") return { kind: attemptedTargetKind(op), id: String(args.userId) };
  const reference = createdIdReference(op, args);
  return isAuthorizationWrite(op) ? { kind: args.userId ? "user" : reference ? "role-from-receipt" : "role", id: String(args.userId ?? reference?.inspectionId ?? args.roleId) }
    : op.startsWith("set_") ? { kind: "registration-settings", id: "registration-settings" }
    : { kind: op === "resolve_measure_appeal" ? "measure-appeal" : op === "deactivate_account" ? "user" : reference ? "measure-from-receipt" : "measure",
      id: String(op === "resolve_measure_appeal" ? args.appealId : args.userId ?? reference?.inspectionId ?? args.measureId) };
}
export function selectPreparedAccount(manifest: PreparedManifest, step: WriteStepInput, op: AccountWriteTool): AccountPreparation | null {
  const selected = manifest.targets[step.targetIndex]?.steps[step.stepIndex];
  if (manifest.taskId !== step.taskId || !selected) return null;
  return readAccountPreparation(selected, op);
}
function readAccountPreparation(selected: PreparedStep, op: AccountWriteTool): AccountPreparation | null {
  if (selected.op !== op || !isValidInspectionInput(op, selected.args) || selected.preconditions.length !== 3 ||
      canonicalJson(normalizeAccountInspectionArguments(op, selected.args)) !== canonicalJson(selected.args)) return null;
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
/** Resolve only the typed target field and its matching frozen identity.
 * Callers supply exclusively verified earlier receipts from the same goal. */
export function resolveAccountStep(step: PreparedStep, baseline: AccountPreparation,
  receipts: ReadonlyMap<string, AccountEffect>): { args: Record<string, unknown>; baseline: AccountPreparation } | null {
  const reference = createdIdReference(step.op, step.args);
  if (!reference) return { args: step.args, baseline };
  const receipt = receipts.get(reference.inspectionId);
  if (!receipt || !receipt.changed || !isTransportUuid(receipt.target.id) ||
      receipt.target.kind !== (reference.key === "roleId" ? "role" : "measure")) return null;
  const facts = JSON.parse(baseline.facts);
  const target = reference.key === "roleId" ? facts.role : facts.measure;
  if (!target || target.id !== reference.inspectionId) return null;
  target.id = receipt.target.id;
  return { args: { ...step.args, [reference.key]: receipt.target.id },
    baseline: { ...baseline, facts: canonicalJson(facts) } };
}
/** Only the fields needed to explain this exact command cross the model
 * boundary. Private CAS/causal facts remain in the immutable artifact. */
export function publicAccountPreconditions(step: PreparedStep, op: AccountWriteTool): TaskCondition[] {
  const state = readAccountPreparation(step, op);
  if (!state) throw new Error("Invalid account preparation");
  const f = JSON.parse(state.facts);
  const list = (value: unknown): string => {
    if (!Array.isArray(value) || !value.every(item => typeof item === "string"))
      throw new Error("Invalid account projection");
    return canonicalJson(value);
  };
  const values: Record<string, TaskCondition["value"]> = {};
  switch (op) {
    case "create_custom_role":
      values.revision = state.revision;
      values.slugAvailable = f.slugExists === false;
      break;
    case "rename_custom_role": case "delete_custom_role": case "replace_role_grants":
      values.revision = state.revision;
      values.roleSlug = f.role.slug;
      values.currentDisplayName = f.role.displayName;
      if (op !== "rename_custom_role") values.explicitAssignmentCount = f.assignments;
      if (op === "replace_role_grants")
        values.appliesToImplicitDefaultRoleUsers = f.role.slug === "user" && f.role.isSystem === true;
      if (op !== "rename_custom_role") values.currentGrants = list(f.role.grants);
      break;
    case "assign_user_role":
      values.revision = state.revision;
      values.currentRoleId = f.user.role.id;
      values.currentRoleDisplayName = f.user.role.displayName;
      values.currentExplicitAssignment = f.user.explicitAssignment;
      values.newRoleDisplayName = f.role.displayName;
      values.newRoleGrants = list(f.role.grants);
      break;
    case "set_user_permission_override":
      values.revision = state.revision;
      values.currentOverride = f.user.overrides[String(step.args.permission)] ?? null;
      values.roleGrantsPermission = f.user.grants.includes(step.args.permission);
      break;
    case "set_google_registration": case "set_email_registration":
      values.version = state.revision;
      values.googleRegistrationEnabled = f.googleRegistrationEnabled;
      values.emailRegistrationEnabled = f.emailRegistrationEnabled;
      break;
    case "create_measure":
      values.revision = state.revision;
      values.targetActive = f.target.active;
      break;
    case "change_measure": case "lift_measure": case "resolve_measure_appeal":
      values.targetUserId = f.target.id;
      values.targetActive = f.target.active;
      values.measureVersion = f.measure.version;
      values.currentRestrictions = list(f.measure.restrictions);
      values.currentExpiry = f.measure.expiresAt;
      values.pendingAppealId = f.measure.appeals.find((a: { status: string }) => a.status === "pending")?.id ?? null;
      break;
    case "deactivate_account":
      values.targetActive = f.target.active;
      break;
  }
  // Fail closed on malformed stored scalar values rather than serializing
  // an arbitrary nested object or the private preparation as a fallback.
  return Object.entries(values).map(([name, value]) => {
    if (value !== null && typeof value !== "string" && typeof value !== "boolean" &&
        !Number.isSafeInteger(value)) throw new Error("Invalid account projection");
    return { name, value };
  });
}
const measureAuthorityName = {
  1: "administrative-level authority",
  2: "privileged administrative authority",
  3: "Owner-level authority",
} as const;
type MeasureFloor = keyof typeof measureAuthorityName;
type MeasurePreview = { restrictions: string[]; expiresAt: string | null; floor: MeasureFloor };

/** Forecast only restrictions, expiry and the minimum issuer authority;
 * runtime still advances a dependent step only from verified own receipts. */
export function createMeasureAuthorityPreview() {
  const planned = new Map<string, MeasurePreview>();
  return (step: PreparedStep): string | null => {
    if (step.op !== "change_measure" && step.op !== "resolve_measure_appeal") return null;
    const appeal = step.op === "resolve_measure_appeal";
    if (appeal && (step.args.outcome !== "accepted" || step.args.remedy !== "change")) return null;
    const state = readAccountPreparation(step, step.op);
    if (!state) throw new Error("Invalid measure preparation");
    const measure = JSON.parse(state.facts).measure;
    const reference = createdIdReference(step.op, step.args);
    if (!isRecord(measure) || typeof measure.id !== "string" || measure.id !== (reference?.inspectionId ?? step.args.measureId) ||
        !Array.isArray(measure.restrictions) || !measure.restrictions.every(item => typeof item === "string") ||
        (measure.expiresAt !== null && typeof measure.expiresAt !== "string") ||
        (measure.issuerFloor !== 1 && measure.issuerFloor !== 2 && measure.issuerFloor !== 3))
      throw new Error("Invalid measure authority projection");
    const key = (reference ? "planned:" : "stored:") + measure.id;
    const earlier = planned.get(key);
    const before = earlier ?? { restrictions: measure.restrictions, expiresAt: measure.expiresAt, floor: measure.issuerFloor };
    const next = { restrictions: normalizeUserMeasureRestrictions(step.args.restrictions), expiresAt: normalizeUserMeasureExpiry(step.args.expiresAt) };
    const changed = userMeasureChangeNeeded(before, next);
    const describe = (text: string) => earlier ? "If the earlier steps for this measure commit, " + text
      : text[0].toUpperCase() + text.slice(1);
    const minimum = measureAuthorityName[before.floor];
    if (appeal && !changed)
      return describe("the restrictions and expiry already match. This appeal remedy requires a substantive change and cannot apply as stated.");
    planned.set(key, { ...next, floor: changed ? 3 : before.floor });
    if (!changed)
      return describe("the restrictions and expiry already match. This is a no-op: the minimum issuer authority stays at " + minimum + ".");
    if (before.floor === 3)
      return describe("the restrictions or expiry change, but the minimum issuer authority stays at Owner-level authority.");
    return describe("the minimum issuer authority for future management of this measure changes from " +
      minimum + " to Owner-level authority if this step commits. Other permission and hierarchy checks still apply.");
  };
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
      if (f.target?.id === a.userId) {
        // The native lifecycle command changes active state without changing
        // the retained identity or its updated_at. Fresh AP-10 operations can
        // target that retained account; only a proven own deactivation may
        // advance the frozen active flag.
        if (op === "deactivate_account" || !f.targetAuthorization ||
            !r.changed || r.target.id !== a.userId || old.target?.active !== true ||
            canonicalJson(f.target) !== canonicalJson(old.target)) return null;
        f.target.active = false;
      }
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
