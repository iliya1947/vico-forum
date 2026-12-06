/** Browser-safe command validation; the caller supplies the authoritative persistence capability. */
import { validateUserMeasureRestrictions, type UserMeasureRestrictionId } from "../app/admin/user-measure-restrictions";
import { InvalidUserMeasureInputError } from "./user-measures-error";

export interface CreateUserMeasureInput {
  id: unknown; actorId: unknown; targetUserId: unknown;
  reason: unknown; restrictions: unknown; expiresAt: unknown;
}
export interface ChangeUserMeasureInput {
  measureId: unknown; operationId: unknown; actorId: unknown;
  expectedVersion: unknown; reason: unknown;
  restrictions: unknown; expiresAt: unknown;
}
export interface LiftUserMeasureInput {
  measureId: unknown; operationId: unknown; actorId: unknown;
  expectedVersion: unknown; reason: unknown;
}

export interface SubmitUserMeasureAppealInput {
  id: unknown; measureId: unknown; actorId: unknown; body: unknown;
}
export interface ResolveUserMeasureAppealInput {
  measureId: unknown; appealId: unknown; operationId: unknown; actorId: unknown;
  expectedVersion: unknown; outcome: unknown; explanation: unknown; remedy: unknown;
  restrictions: unknown; expiresAt: unknown;
}
export interface UserMeasureAppealSubmissionResult {
  id: string; measureId: string; ordinal: number;
}
export interface UserMeasureAppealResolutionResult {
  appealId: string; measureId: string; outcome: "accepted" | "rejected";
  version: number; remedy: "change" | "lift" | null;
}
type AppealOutcome = "accepted" | "rejected";
type AppealRemedy = "change" | "lift" | null;
export interface ValidatedAppealSubmission {
  id: string; measureId: string; actorId: string; body: string;
}
export interface ValidatedAppealResolution {
  measureId: string; appealId: string; operationId: string; actorId: string;
  expectedVersion: number; outcome: AppealOutcome; explanation: string;
  remedy: AppealRemedy; restrictions: UserMeasureRestrictionId[] | null;
  expiresAt: string | null; fingerprint: string;
}

export interface MeasureCreateResult { id: string; version: 1 }
export interface MeasureTransitionResult { id: string; version: number; changed: boolean }

export interface ValidatedCreate {
  id: string; actorId: string; targetUserId: string; reason: string;
  restrictions: UserMeasureRestrictionId[]; expiresAt: string | null; fingerprint: string;
}
export interface ValidatedChange {
  measureId: string; operationId: string; actorId: string; expectedVersion: number;
  reason: string; restrictions: UserMeasureRestrictionId[]; expiresAt: string | null; fingerprint: string;
}
export interface ValidatedLift {
  measureId: string; operationId: string; actorId: string;
  expectedVersion: number; reason: string; fingerprint: string;
}

/** Distinct client-supplied UUID is the create-operation idempotency identity. */

export interface UserMeasureCommandRepository {
  create(input: ValidatedCreate): Promise<MeasureCreateResult>;
  change(input: ValidatedChange): Promise<MeasureTransitionResult>;
  lift(input: ValidatedLift): Promise<MeasureTransitionResult>;
  submitAppeal(input: ValidatedAppealSubmission): Promise<UserMeasureAppealSubmissionResult>;
  resolveAppeal(input: ValidatedAppealResolution): Promise<UserMeasureAppealResolutionResult>;
}

export class UserMeasuresService {
  constructor(private readonly repository: UserMeasureCommandRepository) {}

  async create(input: CreateUserMeasureInput): Promise<MeasureCreateResult> {
    const id = uuid(input.id, "measure id");
    const actorId = identity(input.actorId, "actor id");
    const targetUserId = createTargetIdentity(input.targetUserId);
    const reason = explanation(input.reason);
    const restrictions = restrictionSet(input.restrictions);
    const expiresAt = instant(input.expiresAt);
    const fingerprint = await digest(["create", id, actorId, targetUserId, reason, restrictions, expiresAt]);
    return this.repository.create({ id, actorId, targetUserId, reason, restrictions, expiresAt, fingerprint });
  }

  async change(input: ChangeUserMeasureInput): Promise<MeasureTransitionResult> {
    const measureId = uuid(input.measureId, "measure id");
    const operationId = uuid(input.operationId, "operation id");
    const actorId = identity(input.actorId, "actor id");
    const expectedVersion = version(input.expectedVersion);
    const reason = explanation(input.reason);
    const restrictions = restrictionSet(input.restrictions);
    const expiresAt = instant(input.expiresAt);
    const fingerprint = await digest(["change", measureId, operationId, actorId, expectedVersion, reason, restrictions, expiresAt]);
    return this.repository.change({ measureId, operationId, actorId, expectedVersion, reason, restrictions, expiresAt, fingerprint });
  }

  async lift(input: LiftUserMeasureInput): Promise<MeasureTransitionResult> {
    const measureId = uuid(input.measureId, "measure id");
    const operationId = uuid(input.operationId, "operation id");
    const actorId = identity(input.actorId, "actor id");
    const expectedVersion = version(input.expectedVersion);
    const reason = explanation(input.reason);
    const fingerprint = await digest(["lift", measureId, operationId, actorId, expectedVersion, reason]);
    return this.repository.lift({ measureId, operationId, actorId, expectedVersion, reason, fingerprint });
  }

  /** Caller passes the authenticated session subject; no admin capability is needed. */
  async submitAppeal(input: SubmitUserMeasureAppealInput): Promise<UserMeasureAppealSubmissionResult> {
    return this.repository.submitAppeal({
      id: uuid(input.id, "appeal id"),
      measureId: uuid(input.measureId, "measure id"),
      actorId: identity(input.actorId, "actor id"),
      body: explanation(input.body),
    });
  }

  async resolveAppeal(input: ResolveUserMeasureAppealInput): Promise<UserMeasureAppealResolutionResult> {
    const measureId = uuid(input.measureId, "measure id");
    const appealId = uuid(input.appealId, "appeal id");
    const operationId = uuid(input.operationId, "operation id");
    const actorId = identity(input.actorId, "actor id");
    const expectedVersion = version(input.expectedVersion);
    const outcome: AppealOutcome = input.outcome === "accepted" ? "accepted" :
      input.outcome === "rejected" ? "rejected" : invalidAppealDecision();
    const explanationText = explanation(input.explanation);
    const remedy: AppealRemedy =
      outcome === "rejected" ? null :
      input.remedy === "lift" ? "lift" : input.remedy === "change" ? "change" : invalidAppealDecision();
    if (outcome === "rejected" && input.remedy !== null) {
      throw new InvalidUserMeasureInputError("rejected appeal has no remedy");
    }
    if (remedy !== "change" && (input.restrictions !== null || input.expiresAt !== null)) {
      throw new InvalidUserMeasureInputError("only change remedy accepts restrictions and expiry");
    }
    const restrictions = remedy === "change" ? restrictionSet(input.restrictions) : null;
    const expiresAt = remedy === "change" ? instant(input.expiresAt) : null;
    const fingerprint = await digest([
      "appeal.resolve", measureId, appealId, operationId, actorId, expectedVersion,
      outcome, explanationText, remedy, restrictions, expiresAt,
    ]);
    return this.repository.resolveAppeal({
      measureId, appealId, operationId, actorId, expectedVersion, outcome,
      explanation: explanationText, remedy, restrictions, expiresAt, fingerprint,
    });
  }

}

function invalidAppealDecision(): never {
  throw new InvalidUserMeasureInputError("invalid appeal decision or remedy");
}
function identity(value: unknown, field: string): string {
  if (typeof value !== "string" || !value || value.trim() !== value) {
    throw new InvalidUserMeasureInputError(field + " is invalid");
  }
  return value;
}
// The route and direct service callers must reject malformed user IDs before a
// PostgreSQL text parameter is constructed. Lookup uses the same 2048-byte bound.
function createTargetIdentity(value: unknown): string {
  const targetId = identity(value, "target id");
  if (targetId.includes("\0") || new TextEncoder().encode(targetId).length > 2048) {
    throw new InvalidUserMeasureInputError("target id is invalid");
  }
  return targetId;
}
function uuid(value: unknown, field: string): string {
  if (typeof value !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
    throw new InvalidUserMeasureInputError(field + " must be UUID");
  }
  return value.toLowerCase();
}
function version(value: unknown): number {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 2147483647) {
    throw new InvalidUserMeasureInputError("invalid expected version");
  }
  return value as number;
}
function explanation(value: unknown): string {
  if (typeof value !== "string") throw new InvalidUserMeasureInputError("reason must be text");
  const result = value.trim();
  if (!result || result.includes("\0") || Array.from(result).length > 2000) {
    throw new InvalidUserMeasureInputError("reason must contain 1–2000 code points, without NUL");
  }
  return result;
}
function restrictionSet(value: unknown): UserMeasureRestrictionId[] {
  try {
    return validateUserMeasureRestrictions(value).sort();
  } catch {
    throw new InvalidUserMeasureInputError("invalid restriction keys");
  }
}

/** Explicit offset mandatory; never interpret browser-local ambiguous dates on the server. */
function instant(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== "string") throw new InvalidUserMeasureInputError("expiry must be offset-qualified ISO");
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!m) throw new InvalidUserMeasureInputError("expiry must be offset-qualified ISO");
  const [y, mo, d, h, mi, sec] = m.slice(1, 7).map(Number);
  const ms = Number((m[7] ?? "").padEnd(3, "0"));
  const oh = m[10] ? Number(m[10]) : 0;
  const om = m[11] ? Number(m[11]) : 0;
  if (y < 100 || mo < 1 || mo > 12 || d < 1 || d > 31 ||
      h > 23 || mi > 59 || sec > 59 || oh > 14 || om > 59 || (oh === 14 && om !== 0)) {
    throw new InvalidUserMeasureInputError("expiry calendar or offset is invalid");
  }
  const offset = m[8] === "Z" ? 0 : (m[8].startsWith("-") ? -1 : 1) * (oh * 60 + om);
  const timestamp = Date.UTC(y, mo - 1, d, h, mi, sec, ms) - offset * 60000;
  const local = new Date(timestamp + offset * 60000);
  if (!Number.isFinite(timestamp) || local.getUTCFullYear() !== y ||
      local.getUTCMonth() + 1 !== mo || local.getUTCDate() !== d ||
      local.getUTCHours() !== h || local.getUTCMinutes() !== mi ||
      local.getUTCSeconds() !== sec) {
    throw new InvalidUserMeasureInputError("expiry calendar is invalid");
  }
  return new Date(timestamp).toISOString();
}
async function digest(fields: unknown[]): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(fields));
  const buffer = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join("");
}
