import { debitControlBudget } from "./budget.server";
import { preparedTaskArtifactByteLimit, readArtifactByteLimit, readResultByteLimit } from "./read-result-limits";
import { isComplaintWriteTool, prepareComplaintCommand, applyComplaintCommand, ComplaintCommandStale, type ComplaintPreparation } from "../../db/complaint-command";
import { selectPreparedComplaint, complaintReceipt, verifyComplaintEffect, advanceComplaintPreparation, type ComplaintCausalEffect } from "./complaint-command.server";
import { ComplaintConflictError, ComplaintForbiddenError, ComplaintInputError, ComplaintNotFoundError } from "../../db/complaints-domain";
import { isAccountWriteTool, isAuthorizationWrite, prepareAccountCommand, applyAccountCommand, AccountCommandStale, AccountCommandConflict, type AccountPreparation, type AccountEffect } from "../../db/account-command";
import { selectPreparedAccount, accountReceipt, advanceAccountPreparation, verifyAccountEffect, resolveAccountStep, type AccountCausalEffect } from "./account-command.server";
import { AuthorizationForbiddenError, AuthorizationNotFoundError, AuthorizationRoleAssignedError, AuthorizationRoleSlugConflictError } from "../../db/authorization-repository";
import { InvalidAuthorizationInputError } from "../../db/authorization-service";
import { UserMeasureConflictError, UserMeasureNotFoundError, InvalidUserMeasureInputError } from "../../db/user-measures";
import { UserMeasureForbiddenError } from "../../db/user-measure-authority";
import { RegistrationSettingsConflictError, RegistrationSettingsForbiddenError, RegistrationSettingsValidationError } from "../../db/registration-settings";
import { OwnerAccountLifecycleForbiddenError, OwnerAccountLifecycleTargetMissingError, OwnerAccountLifecycleConflictError, OwnerAccountLifecycleValidationError } from "../../db/owner-account-lifecycle";
import type { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { applyTopicPin, applyTopicClosure, applyTopicSolved, applyBestAnswer, applySourceLocaleCorrection, applyContentVisibility, applyHelpSolutionModeration, applyHelpDuplicateConfirmation, applyHelpDuplicateRemoval, applyHelpDuplicateAppealResolution, applyHelpSignalReview, isHelpSignalKind, type HelpSignalKind, type HelpSignalResolution, type HelpSignalReviewResult, type HelpSignalTerminalOutcome, type HelpSignalReviewEffect, type HelpSolutionModerationStatus, type HelpDuplicateAppealResolution, type HelpDuplicateResult, ForumAuthorizationError, ForumEntityNotFoundError, ForumStateConflictError } from "../../db/forum-repository";
import { applyTopicMove, type TopicMovePreparation } from "../../db/topic-move";
import { selectPreparedMove, moveReceipt, verifyMoveReceipt, moveRequiresVisibility } from "./move-command.server";
import { applyPreparedStructure, isStructureOperation, StructureConflictError, StructureNotFoundError, StructureForbiddenError, StructureValidationError, type StructurePreparation } from "../../db/forum-structure";
import { isStructureControlId, selectPreparedStructure, structureReceipt, verifyStructureReceipt, advanceStructurePreparation, type StructureCausalEffect } from "./structure-command.server";
import { normalizeCorrectedSourceLocale, validateVisibilityCommand, normalizeHelpModerationReason } from "../../db/forum-service";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { AccountInactiveError, AccountMissingError } from "../../db/account-state";
import { UserMeasureRestrictedError, withOwnerUserMeasureAdmission } from "../../db/user-measure-policy";
import { effectivePermission } from "../../db/authorization-repository";
import { isTopicFlagWriteRequest, isTopicFlagWriteTool, isPinWriteTool, isSolutionWriteTool, isSolutionPreparation, isLocaleWriteTool, isLocalePreparation, isVisibilityWriteTool, isVisibilityPreparation, isModerationPreparation, isDuplicatePreparation, isDuplicateWriteTool, isSignalPreparation, isSignalOutcome, isSignalEffect, validSignalEffect, preparedTopicHidden, topicWriteTargetKind, parseAffectedSignals, sameTopicState, topicFlagPermission, selectPreparedTopicFlag, type TopicPreparation, type TopicFlagWriteRequest } from "./pin-command.server";
import { readPreparedTask, type PreparedManifest } from "./prepared-task.server";
import { createdIdReference } from "./inspection-tool-contract";
import { AuthLifecycleTransaction } from "../auth/lifecycle-transaction.server";
import { ForumControlDenied, requireLockedForumControlGrant, type ForumControlGrant, type ForumControlScope } from "./delegation-admission.server";
import { loadForumControlGrant, requireRegisteredClientResource } from "./delegation-store.server";
import type { ForumControlOAuthConfig } from "./oauth-provider.server";
import type { VerifiedRequestDelivery } from "./github-transport.server";
import { canonicalJson, exactKeys, isReadTransportRequest, isRecord, isTransportUuid, readRequestDigest, type ReadTransportRequest } from "./transport-wire.server";
import { attemptedTargetKind, forumControlScopes, type WriteToolName, type WriteStepInput } from "./write-tool-contract";

type Connection = Pick<Client, "query">;
const readScope = forumControlScopes.read;
const writeScope = forumControlScopes.write;
export type WriteTerminalStatus = "committed" | "denied" | "stale" | "conflict" | "unavailable" | "not-committed";
export class TopicFlagWriteRejected extends Error {
  constructor(readonly status: Exclude<WriteTerminalStatus, "committed"> | "skipped", readonly code: string) {
    super("Forum control write rejected"); this.name = "TopicFlagWriteRejected";
  }
}
function writeFailure(error: unknown, tool: string): TopicFlagWriteRejected {
  if (error instanceof TopicFlagWriteRejected) return error;
  if (error instanceof ComplaintCommandStale || error instanceof ComplaintConflictError) return new TopicFlagWriteRejected("stale", "complaint-command-baseline-changed");
  if (error instanceof ComplaintForbiddenError || error instanceof ComplaintNotFoundError) return new TopicFlagWriteRejected("denied", "complaint-admission-denied");
  if (error instanceof ComplaintInputError) return new TopicFlagWriteRejected("conflict", "invalid-complaint-command");
  if (error instanceof AccountCommandStale || error instanceof UserMeasureConflictError || error instanceof RegistrationSettingsConflictError || error instanceof OwnerAccountLifecycleConflictError)
    return new TopicFlagWriteRejected("stale", "account-command-baseline-changed");
  if (error instanceof AccountCommandConflict || error instanceof AuthorizationRoleAssignedError || error instanceof AuthorizationRoleSlugConflictError || error instanceof InvalidAuthorizationInputError ||
      error instanceof InvalidUserMeasureInputError || error instanceof RegistrationSettingsValidationError || error instanceof OwnerAccountLifecycleValidationError)
    return new TopicFlagWriteRejected("conflict", "invalid-account-command");
  if (error instanceof AuthorizationForbiddenError || error instanceof AuthorizationNotFoundError || error instanceof UserMeasureNotFoundError ||
      error instanceof UserMeasureForbiddenError || error instanceof RegistrationSettingsForbiddenError || error instanceof OwnerAccountLifecycleForbiddenError || error instanceof OwnerAccountLifecycleTargetMissingError)
    return new TopicFlagWriteRejected("denied", "write-admission-denied");
  if (error instanceof StructureConflictError) return new TopicFlagWriteRejected(error.reason === "stale" || error.reason === "parent-changed" ? "stale" : "conflict", "structure-" + error.reason);
  if (error instanceof StructureValidationError) return new TopicFlagWriteRejected("conflict", "invalid-structure-command");
  if (error instanceof StructureNotFoundError || error instanceof StructureForbiddenError) return new TopicFlagWriteRejected("denied", "write-admission-denied");
  if (error instanceof ForumStateConflictError) return new TopicFlagWriteRejected("stale",
    tool === "pin_topic" || tool === "unpin_topic" ? "topic-pin-baseline-changed"
      : tool === "resolve_help_signal" ? "help-signal-baseline-changed"
      : isDuplicateWriteTool(tool) ? "help-duplicate-baseline-changed"
      : tool === "set_help_solution_moderation" ? "help-moderation-baseline-changed"
      : isVisibilityWriteTool(tool) ? "visibility-baseline-changed"
      : isLocaleWriteTool(tool) ? "source-locale-baseline-changed"
      : tool === "set_topic_solved" || tool === "set_best_answer" ? "topic-solution-baseline-changed" : "topic-closure-baseline-changed");
  if (error instanceof ForumControlDenied || error instanceof ForumAuthorizationError || error instanceof AccountInactiveError ||
      error instanceof AccountMissingError || error instanceof UserMeasureRestrictedError || error instanceof ForumEntityNotFoundError)
    return new TopicFlagWriteRejected("denied", "write-admission-denied");
  return new TopicFlagWriteRejected("unavailable", "write-rolled-back");
}
export type OverviewOutcome =
  | { status: "read-ok"; result: Record<string, unknown>; code?: string;
      artifact?: { id: string; data: Record<string, unknown> } }
  | { status: "denied" | "unavailable" | "stale" | "conflict"; code?: string };

export interface OverviewRequestRow {
  id: string;
  requestRef: string;
  receiptRef: string;
  grantId: string;
  ownerId: string;
  sessionId: string;
  digest: string;
  tool: string;
  code: string | null;
  createdAt: Date;
  expiresAt: Date;
  acceptedAt: Date | null;
  startedAt: Date | null;
  /** Stage D admits exactly one attempt; its durable started_at is never reset. */
  attempt: number;
  finishedAt: Date | null;
  requestCommentId: string | null;
  receiptCommentId: string | null;
  outcome: OverviewOutcome["status"] | WriteTerminalStatus | null;
  commandId: string | null;
  taskId: string | null;
  targetIndex: number | null;
  stepIndex: number | null;
  manifestDigest: string | null;
  taskMode: string | null;
  replayOf: string | null;
  expired: boolean;
  receiptExpired: boolean;
}
// These outcome_code values describe transport only, before acceptance.
// Legacy NULL is deliberately not proof that no comment was sent.
export const requestPublicationReady = "request-delivery-not-sent";
export const requestPublicationUnconfirmed = "request-delivery-unconfirmed";
export const requestPublicationObserved = "request-delivery-observed";

type RequestReplyLookup =
  | { kind: "request"; row: OverviewRequestRow }
  | { kind: "receipt-expired"; identity: { id: string; taskId: string; commandId: string; tool: WriteToolName } };

const projection = 'id,request_ref as "requestRef",receipt_ref as "receiptRef",grant_id as "grantId",' +
  'owner_id as "ownerId",session_id as "sessionId",digest,created_at as "createdAt",expires_at as "expiresAt",' +
  'accepted_at as "acceptedAt",started_at as "startedAt",finished_at as "finishedAt",' +
  'case when started_at is null then 0 else 1 end as attempt,' +
  'request_comment_id as "requestCommentId",receipt_comment_id as "receiptCommentId",outcome,tool,outcome_code as code,' +
  'command_id as "commandId",task_id as "taskId",target_index as "targetIndex",step_index as "stepIndex",manifest_digest as "manifestDigest",task_mode as "taskMode",' +
  'replay_of as "replayOf",expires_at<=clock_timestamp() as expired,' +
  "expires_at+interval '30 days'<=clock_timestamp() as \"receiptExpired\"";

/** A task-progress observation refers only to existing command receipts.
 * It is registered for UUID/digest correlation, but is never a delivery. */
export function isTaskProgressObservation(row: OverviewRequestRow): boolean {
  return row.tool === "read_task_status" && !row.commandId && row.code === "task-progress-observation";
}

export class RequestIdConflict extends Error {
  constructor() { super("Forum control request ID conflict"); this.name = "RequestIdConflict"; }
}

function sameGrant(row: OverviewRequestRow, grant: ForumControlGrant): boolean {
  return row.grantId === grant.id && row.ownerId === grant.userId && row.sessionId === grant.sessionId;
}

function sameStep(row: OverviewRequestRow, step: WriteStepInput): boolean {
  return row.commandId !== null && row.replayOf === null && row.taskId === step.taskId &&
    row.targetIndex === step.targetIndex && row.stepIndex === step.stepIndex;
}

type AttemptedTarget = { kind: string; id: string };
/** A createdBy reference names an inspection, never an unverified resource. */
export type PlannedTarget = AttemptedTarget | { kind: string; inspectionId: string };
function readAttemptedTarget(tool: WriteToolName, value: unknown): AttemptedTarget | null {
  const kind = attemptedTargetKind(tool);
  if (!exactKeys(value, ["kind", "id"]) || value.kind !== kind ||
      typeof value.id !== "string" || !value.id.length ||
      (isStructureOperation(tool) ? !isStructureControlId(value.id) : value.id.length > 2048) ||
      (kind === "category-collection" && value.id !== "ordinary-categories") ||
      (kind === "registration-settings" && value.id !== "registration-settings") ||
      (kind === "complaint-priority-settings" && value.id !== "global")) return null;
  return { kind, id: value.id };
}

type TaskCommandRow = OverviewRequestRow & { result: unknown };
export interface TaskProgressStep {
  targetIndex: number;
  stepIndex: number;
  op: WriteToolName;
  row?: OverviewRequestRow;
  skipped: boolean;
  plannedTarget?: PlannedTarget;
}
export interface TaskProgress {
  taskId: string;
  mode: PreparedManifest["mode"];
  digest: string | null;
  coverage: "manifest" | "receipts-only";
  steps: TaskProgressStep[];
}

function taskStepState(row: OverviewRequestRow | undefined): "pending" | "committed" | "stopped" {
  if (!row) return "pending";
  if (row.finishedAt) return row.outcome === "committed" ? "committed" : "stopped";
  // Expiry or a recorded uncertain attempt blocks this goal, but must not
  // be represented as a proven rollback. Independent goals may continue.
  return row.expired || row.code === "write-unconfirmed" ? "stopped" : "pending";
}

function relatedOriginal(value: TopicPreparation) {
  if (isDuplicatePreparation(value)) return { id: value.originalTopicId, titleRevisionId: value.originalTitleRevisionId,
    visibilityVersion: value.originalVisibilityVersion, locationVersion: value.originalLocationVersion };
  if (isSignalPreparation(value) && value.signalOriginalId) return { id: value.signalOriginalId, titleRevisionId: value.signalOriginalTitleRevisionId,
    visibilityVersion: value.signalOriginalVisibilityVersion, locationVersion: value.signalOriginalLocationVersion };
  return null;
}
function advanceOriginal(value: TopicPreparation, revision: string | null, visibility: number | null): TopicPreparation {
  if (isDuplicatePreparation(value)) return { ...value, originalTitleRevisionId: revision, originalVisibilityVersion: visibility };
  if (isSignalPreparation(value)) return { ...value, signalOriginalTitleRevisionId: revision, signalOriginalVisibilityVersion: visibility };
  throw new TopicFlagWriteRejected("stale", "causal-original-baseline-unavailable");
}
type CommandPreparation = TopicPreparation | StructurePreparation | TopicMovePreparation;
const isStructurePreparation = (value: CommandPreparation): value is StructurePreparation => "resourceId" in value;
const isMovePreparation = (value: CommandPreparation): value is TopicMovePreparation => "oldSectionId" in value;
function selectPreparedCommand(manifest: PreparedManifest, step: WriteStepInput, tool: TopicFlagWriteRequest["tool"]): CommandPreparation | null {
  return tool === "move_topic" ? selectPreparedMove(manifest, step) : isStructureOperation(tool) ? selectPreparedStructure(manifest, step, tool) : selectPreparedTopicFlag(manifest, step, tool);
}
type ResolvedAccountCommand = { args: Record<string, unknown>; baseline: AccountPreparation };
function sameBaselineAccount(a: AccountPreparation, b: AccountPreparation): boolean { return a.revision === b.revision && a.facts === b.facts; }
function sameBaseline(a: CommandPreparation, b: CommandPreparation): boolean {
  return Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([key, value]) =>
    Object.hasOwn(b, key) && Reflect.get(b, key) === value);
}

function readSupersededIds(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > 100 || !value.every(id => typeof id === "string" && id.trim().length > 0 && id.length <= 2048) ||
      new Set(value).size !== value.length) return null;
  return value;
}
function sameIds(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every(id => b.includes(id));
}
function duplicateReceiptEffect(tool: string, payload: Record<string, unknown>) {
  const ids = readSupersededIds(payload.supersededSignalIds);
  if (!ids || payload.changed !== true || !isTransportUuid(payload.eventId) ||
      typeof payload.version !== "string" || !/^[1-9][0-9]{0,18}$/.test(payload.version) ||
      BigInt(payload.version) > 9223372036854775807n || Object.hasOwn(payload, "revisionId") ||
      typeof payload.relationshipId !== "string" || !payload.relationshipId.trim() || payload.relationshipId.length > 2048 ||
      !(payload.appealId === null || (typeof payload.appealId === "string" && payload.appealId.trim() && payload.appealId.length <= 2048))) return null;
  if (tool === "confirm_help_duplicate") {
    if (!isTransportUuid(payload.relationshipId) || payload.appealId !== null || payload.appealOutcome !== null) return null;
  } else if (tool === "remove_help_duplicate") {
    if (ids.length || payload.appealOutcome !== (payload.appealId === null ? null : "accepted")) return null;
  } else if (tool === "resolve_help_duplicate_appeal") {
    if (ids.length || payload.appealId === null || (payload.appealOutcome !== "accepted" && payload.appealOutcome !== "rejected")) return null;
  } else return null;
  return { changed: true, version: payload.version, eventId: payload.eventId, relationshipId: payload.relationshipId,
    appealId: payload.appealId as string | null, appealOutcome: payload.appealOutcome as HelpDuplicateAppealResolution | null, supersededSignalIds: ids } as const;
}
function signalReceiptEffect(payload: Record<string, unknown>) {
  const ids = readSupersededIds(payload.supersededSignalIds);
  if (!ids || payload.changed !== true || !isTransportUuid(payload.eventId) ||
      typeof payload.version !== "string" || !/^[1-9][0-9]{0,18}$/.test(payload.version) ||
      BigInt(payload.version) > 9223372036854775807n || Object.hasOwn(payload, "revisionId") ||
      !isHelpSignalKind(payload.signalKind) || !isSignalOutcome(payload.signalOutcome) || !isSignalEffect(payload.signalEffect) ||
      !validSignalEffect(payload.signalKind, payload.signalOutcome, payload.signalEffect) ||
      (payload.signalEffect === "duplicate" ? !isTransportUuid(payload.relationshipId) : payload.relationshipId !== null) ||
      (payload.signalOutcome === "rejected" && ids.length !== 0) ||
      Object.hasOwn(payload, "appealId") || Object.hasOwn(payload, "appealOutcome")) return null;
  return { changed: true, version: payload.version, eventId: payload.eventId, signalKind: payload.signalKind,
    signalOutcome: payload.signalOutcome, signalEffect: payload.signalEffect, relationshipId: payload.relationshipId as string | null,
    supersededSignalIds: ids } as const;
}
function validCommentId(id: string): boolean {
  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) && String(Number(id)) === id;
}

/** One request-local PG connection, with the canonical account/session/grant
 * lock order. No GitHub network operation is allowed inside this store. */
export class PostgresOverviewRequests {
  private readonly lifecycle: AuthLifecycleTransaction;
  constructor(private readonly db: Connection, private readonly binding: ForumControlOAuthConfig) {
    this.lifecycle = new AuthLifecycleTransaction(db);
  }

  private transaction<T>(work: () => Promise<T>): Promise<T> {
    return this.lifecycle.runAdapterOperation(work, true);
  }

  private async lockedGrant(id: string, userId: string, sessionId: string, scope: ForumControlScope = readScope): Promise<ForumControlGrant> {
    const grant = await requireLockedForumControlGrant(this.db, this.lifecycle, this.binding, id, { userId, sessionId },
      (db, grantId) => loadForumControlGrant(db, grantId, true), scope);
    await requireRegisteredClientResource(this.db, this.binding);
    return grant;
  }

  private async row(id: string, lock = false): Promise<OverviewRequestRow | null> {
    if (!isTransportUuid(id)) return null;
    const result = await this.db.query<OverviewRequestRow>(
      "select " + projection + " from forum_control_request where id=$1" + (lock ? " for update" : ""), [id]);
    return result.rows[0] ?? null;
  }

  /** Retain only server-derived kind metadata, never a signal's explanation
   * or model-supplied permission, for pending and retained receipt admission. */
  private async storedSignalKind(row: OverviewRequestRow): Promise<HelpSignalKind | undefined> {
    if (row.tool !== "resolve_help_signal") return undefined;
    const value = (await this.db.query<{ kind: unknown }>(
      "select case when finished_at is null then input->>'signalKind' else result->>'signalKind' end as kind from forum_control_request where id=$1",
      [row.id])).rows[0]?.kind;
    if (!isHelpSignalKind(value)) throw new ForumControlDenied();
    return value;
  }

  private async storedMoveVisibility(row: OverviewRequestRow): Promise<boolean | undefined> {
    if (row.tool !== "move_topic") return undefined;
    const saved = (await this.db.query<{ visibility: unknown; hidden: unknown }>(
      "select case when finished_at is null then input->'moveVisibility' else result->'moveVisibility' end as visibility, " +
      "result->'isHidden' as hidden from forum_control_request where id=$1", [row.id])).rows[0];
    if (typeof saved?.visibility !== "boolean" || (saved.hidden === true && !saved.visibility))
      throw new ForumControlDenied();
    return saved.visibility;
  }

  private async admitCommandStatus(row: OverviewRequestRow, grant: ForumControlGrant) {
    if (row.tool === "move_topic") {
      if (!await effectivePermission(this.db, grant.userId, "forum.topic.move", this.binding.ownerUserId) ||
          (await this.storedMoveVisibility(row) && !await effectivePermission(this.db, grant.userId, "forum.content.visibility.manage", this.binding.ownerUserId)))
        throw new ForumControlDenied();
    }
    if (row.tool === "resolve_help_signal" && !await effectivePermission(this.db, grant.userId,
      topicFlagPermission("resolve_help_signal", await this.storedSignalKind(row)), this.binding.ownerUserId))
      throw new ForumControlDenied();
  }

  // Do not take a request-row lock before the account/session/grant locks.
  private async withRequest<T>(id: string, expected: ForumControlGrant | undefined,
    work: (row: OverviewRequestRow, grant: ForumControlGrant) => Promise<T>, delivery = false): Promise<T | null> {
    return this.transaction(async () => {
      const existing = await this.row(id);
      if (!existing || existing.replayOf || (expected && !sameGrant(existing, expected))) return null;
      const grant = await this.lockedGrant(existing.grantId, existing.ownerId, existing.sessionId,
        delivery && existing.commandId ? writeScope : readScope);
      const row = await this.row(id, true);
      if (!row || row.replayOf || !sameGrant(row, grant)) return null;
      return work(row, grant);
    });
  }

  private async command(step: WriteStepInput): Promise<OverviewRequestRow | null> {
    if (!isTransportUuid(step.taskId) || !Number.isSafeInteger(step.targetIndex) || step.targetIndex < 0 || step.targetIndex >= 100 ||
        !Number.isSafeInteger(step.stepIndex) || step.stepIndex < 0 || step.stepIndex >= 100) return null;
    return (await this.db.query<OverviewRequestRow>(
      "select " + projection + " from forum_control_request where task_id=$1 and target_index=$2 and step_index=$3 " +
      "and command_id is not null and replay_of is null", [step.taskId, step.targetIndex, step.stepIndex])).rows[0] ?? null;
  }

  /** Called only while holding the live exact-Owner account/grant locks.
   * All registration and native commit paths take these same locks. Thus
   * this ordered task view cannot admit competing effects in the same task.
   * No topic locks are taken by this query. */
  private async orderedCommands(manifest: PreparedManifest, request: TopicFlagWriteRequest,
    grant: ForumControlGrant, currentId?: string): Promise<Map<string, TaskCommandRow>> {
    const step = request.arguments;
    const rows = (await this.db.query<TaskCommandRow>(
      "select " + projection + ",result from forum_control_request where task_id=$1 and command_id is not null and replay_of is null",
      [manifest.taskId])).rows;
    const byStep = new Map<string, TaskCommandRow>();
    for (const row of rows) {
      if (!sameGrant(row, grant) || row.taskMode !== manifest.mode || (row.manifestDigest !== manifest.digest &&
          !(manifest.mode === "single" && row.manifestDigest === null)) ||
          row.targetIndex === null || row.stepIndex === null ||
          manifest.targets[row.targetIndex]?.steps[row.stepIndex]?.op !== row.tool)
        throw new TopicFlagWriteRejected("conflict", "task-manifest-changed");
      byStep.set(row.targetIndex + ":" + row.stepIndex, row);
    }
    for (let target = 0; target <= step.targetIndex; target++) {
      const limit = target === step.targetIndex ? step.stepIndex : manifest.targets[target].steps.length;
      for (let index = 0; index < limit; index++) {
        const prior = byStep.get(target + ":" + index);
        const state = taskStepState(prior);
        if (state === "pending") throw new TopicFlagWriteRejected("conflict", "previous-step-pending");
        if (state === "stopped") {
          if (target === step.targetIndex) throw new TopicFlagWriteRejected("skipped", "previous-step-blocked");
          break; // stop only this previous, independent bulk goal
        }
      }
    }
    if (rows.some(row => row.id !== currentId && taskStepState(row) === "pending"))
      throw new TopicFlagWriteRejected("conflict", "task-step-in-progress");

    return byStep;
  }

  private async complaintBaseline(manifest: PreparedManifest, request: TopicFlagWriteRequest,
    rows: TaskCommandRow[], baseline: ComplaintPreparation): Promise<ComplaintPreparation> {
    if (!isComplaintWriteTool(request.tool)) throw new TopicFlagWriteRejected("conflict", "prepared-step-mismatch");
    const step = request.arguments;
    const selected = manifest.targets[step.targetIndex].steps[step.stepIndex];
    const byStep = new Map(rows.map(row => [row.targetIndex + ":" + row.stepIndex, row]));
    const ancestors = new Set<number>();
    const collect = (index: number) => {
      if (ancestors.has(index)) return;
      for (const parent of manifest.targets[step.targetIndex].steps[index].after ?? []) collect(parent);
      ancestors.add(index);
    };
    for (const index of selected.after ?? []) collect(index);
    const effects: ComplaintCausalEffect[] = [];
    for (const index of [...ancestors].sort((a, b) => a - b)) {
      const predecessor = manifest.targets[step.targetIndex].steps[index];
      const prior = byStep.get(step.targetIndex + ":" + index);
      if (!prior || prior.taskId !== manifest.taskId || prior.manifestDigest !== manifest.digest || prior.taskMode !== manifest.mode ||
          prior.replayOf !== null || prior.targetIndex !== step.targetIndex || prior.stepIndex !== index || prior.tool !== predecessor.op ||
          !isTransportUuid(prior.commandId) || taskStepState(prior) !== "committed" || !isComplaintWriteTool(predecessor.op) || !isRecord(prior.result) ||
          prior.result.status !== "committed" || prior.result.op !== predecessor.op || prior.result.commandId !== prior.commandId ||
          prior.result.requestId !== prior.id || prior.result.taskId !== manifest.taskId)
        throw new TopicFlagWriteRejected("stale", "causal-complaint-receipt-unavailable");
      const original = selectPreparedComplaint(manifest, { ...step, stepIndex: index }, predecessor.op);
      const before = original && advanceComplaintPreparation(predecessor.op, original, effects);
      const receipt = complaintReceipt(predecessor.op, prior.result);
      if (!before || !receipt || !verifyComplaintEffect(predecessor.op, predecessor.args, before, receipt))
        throw new TopicFlagWriteRejected("stale", "causal-complaint-receipt-inconsistent");
      if (predecessor.op !== "set_complaint_priority_weights" && !(await this.db.query(
        `select 1 from forum_complaint_events e where e.id=$1 and e.case_id=$2 and e.actor_user_id=$3 and e.operation_id=$4
          and e.kind=$5 and coalesce(e.note_id,e.decision_id,e.appeal_id,e.case_id)=$6
          and ($5<>'decided' or exists(select 1 from forum_complaint_decisions d where d.id=e.decision_id and d.case_id=e.case_id and d.outcome=$7))
          and ($5<>'appeal-resolved' or exists(select 1 from forum_complaint_appeals a where a.id=e.appeal_id and a.case_id=e.case_id and a.status='resolved' and a.outcome=$7))
          and ($5<>'priority-changed' or e.priority_override is not distinct from $8::int)`,
        [receipt.eventId, before.caseId, prior.ownerId, prior.commandId,
          predecessor.op === "append_complaint_note" ? "noted" : predecessor.op === "decide_complaint" ? "decided" : predecessor.op === "resolve_complaint_appeal" ? "appeal-resolved" : "priority-changed",
          receipt.noteId ?? receipt.decisionId ?? receipt.appealId ?? before.caseId, predecessor.args.outcome ?? null, predecessor.args.priority ?? null])).rowCount)
        throw new TopicFlagWriteRejected("stale", "causal-complaint-event-unavailable");
      effects.push({ op: predecessor.op, args: predecessor.args, before, receipt });
    }
    const advanced = advanceComplaintPreparation(request.tool, baseline, effects);
    if (!advanced) throw new TopicFlagWriteRejected("stale", "causal-complaint-baseline-unavailable");
    return advanced;
  }

  private async orderedAccountBaseline(manifest: PreparedManifest, request: TopicFlagWriteRequest,
    grant: ForumControlGrant, currentId?: string): Promise<ResolvedAccountCommand> {
    if (!isAccountWriteTool(request.tool)) throw new TopicFlagWriteRejected("conflict", "prepared-step-mismatch");
    const step = request.arguments;
    const baseline = selectPreparedAccount(manifest, step, request.tool);
    if (!baseline) throw new TopicFlagWriteRejected("conflict", "prepared-step-mismatch");
    const byStep = await this.orderedCommands(manifest, request, grant, currentId);
    // Registration validates the coordinate and order, not causal effects.
    // A terminal causal failure must belong to a durable, claimed command;
    // completeTopicFlag records its proven no-effect receipt after rollback.
    if (!currentId)
      return { args: manifest.targets[step.targetIndex].steps[step.stepIndex].args, baseline };
    return this.accountBaselineBeforeAdmission(manifest, request, [...byStep.values()], baseline);
  }

  private async accountBaselineBeforeAdmission(manifest: PreparedManifest, request: TopicFlagWriteRequest,
    rows: TaskCommandRow[], baseline: AccountPreparation): Promise<ResolvedAccountCommand> {
    if (!isAccountWriteTool(request.tool)) throw new TopicFlagWriteRejected("conflict", "prepared-step-mismatch");
    const step = request.arguments;
    const byStep = new Map(rows.map(row => [row.targetIndex + ":" + row.stepIndex, row]));
    const selected = manifest.targets[step.targetIndex].steps[step.stepIndex];
    const effects: AccountCausalEffect[] = [];
    const receipts = new Map<string, AccountEffect>();
    const ancestors = new Set<number>();
    const collect = (index: number) => {
      if (ancestors.has(index)) return;
      for (const parent of manifest.targets[step.targetIndex].steps[index].after ?? []) collect(parent);
      ancestors.add(index);
    };
    for (const index of selected.after ?? []) collect(index);
    for (const index of [...ancestors].sort((a, b) => a - b)) {
      const predecessor = manifest.targets[step.targetIndex].steps[index];
      const prior = byStep.get(step.targetIndex + ":" + index);
      if (!prior || prior.taskId !== manifest.taskId || prior.manifestDigest !== manifest.digest || prior.taskMode !== manifest.mode ||
          prior.replayOf !== null || prior.targetIndex !== step.targetIndex || prior.stepIndex !== index || prior.tool !== predecessor.op ||
          !isTransportUuid(prior.commandId) || taskStepState(prior) !== "committed" || !isAccountWriteTool(predecessor.op) || !isRecord(prior.result) ||
          prior.result.status !== "committed" || prior.result.op !== predecessor.op || prior.result.commandId !== prior.commandId ||
          prior.result.requestId !== prior.id || prior.result.taskId !== manifest.taskId || typeof prior.result.accountPosition !== "string")
        throw new TopicFlagWriteRejected("stale", "causal-account-receipt-unavailable");
      const original = selectPreparedAccount(manifest, { ...step, stepIndex: index }, predecessor.op);
      const resolved = original && resolveAccountStep(predecessor, original, receipts);
      const before = resolved && advanceAccountPreparation(predecessor.op, resolved.args, resolved.baseline, effects);
      const receipt = accountReceipt(predecessor.op, prior.result);
      if (!resolved || !before || !receipt || !verifyAccountEffect(predecessor.op, resolved.args, before, receipt, prior.commandId))
        throw new TopicFlagWriteRejected("stale", "causal-account-receipt-inconsistent");
      if (predecessor.op === "create_custom_role" || predecessor.op === "create_measure") {
        const role = predecessor.op === "create_custom_role";
        // A creation receipt identifies its native event as well as its
        // command. The identity is never taken from a fresh resource search.
        if ((role && prior.result.accountPosition !== receipt.version) || !(await this.db.query(
          "select 1 from admin_history where id=$1 and actor_id=$2 and action=$3 and target_type=$4 and target_id=$5 and position::text=$6",
          [receipt.eventId, prior.ownerId, role ? "role.created" : "measure.created", role ? "role" : "user-measure",
            receipt.target.id, prior.result.accountPosition])).rowCount)
          throw new TopicFlagWriteRejected("stale", "causal-account-receipt-inconsistent");
      }
      receipts.set(predecessor.inspectionId, receipt);
      effects.push({ op: predecessor.op, args: resolved.args, before, receipt, position: prior.result.accountPosition });
    }
    const resolved = resolveAccountStep(selected, baseline, receipts);
    const advanced = resolved && advanceAccountPreparation(request.tool, resolved.args, resolved.baseline, effects);
    if (!resolved || !advanced) throw new TopicFlagWriteRejected("stale", "causal-account-baseline-unavailable");
    return { args: resolved.args, baseline: advanced };
  }

  private async orderedTopicFlagBaseline(manifest: PreparedManifest, request: TopicFlagWriteRequest,
    grant: ForumControlGrant, currentId?: string): Promise<CommandPreparation> {
    const step = request.arguments;
    const baseline = selectPreparedCommand(manifest, step, request.tool);
    if (!baseline) throw new TopicFlagWriteRejected("conflict", "prepared-step-mismatch");
    const byStep = await this.orderedCommands(manifest, request, grant, currentId);

    if (!currentId) return baseline;
    const selected = manifest.targets[step.targetIndex].steps[step.stepIndex];
    if (isStructurePreparation(baseline) || isMovePreparation(baseline)) {
      if (!isStructureOperation(request.tool) && request.tool !== "move_topic") throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
      const effects: StructureCausalEffect[] = [];
      let moveExpected = isMovePreparation(baseline) ? { ...baseline } : undefined;
      for (const index of selected.after ?? []) {
        const predecessor = manifest.targets[step.targetIndex].steps[index], prior = byStep.get(step.targetIndex + ":" + index);
        if (!prior || taskStepState(prior) !== "committed" || !isRecord(prior.result) ||
            prior.result.status !== "committed" || prior.result.op !== predecessor.op ||
            prior.result.commandId !== prior.commandId || prior.result.requestId !== prior.id || prior.result.taskId !== manifest.taskId)
          throw new TopicFlagWriteRejected("stale", "causal-structure-receipt-unavailable");
        const coordinate = { ...step, stepIndex: index };
        if (predecessor.op === "move_topic") {
          const initial = selectPreparedMove(manifest, coordinate), receipt = moveReceipt(prior.result);
          const globalVersion = effects.at(-1)?.receipt.version ?? baseline.structureVersion;
          if (!initial || !receipt || initial.structureVersion !== baseline.structureVersion ||
              receipt.structureVersion !== globalVersion || receipt.target.id !== initial.topicId || receipt.currentSectionId !== initial.targetSectionId)
            throw new TopicFlagWriteRejected("stale", "causal-move-receipt-inconsistent");
          if (moveExpected && moveExpected.topicId === initial.topicId) {
            if (initial.locationVersion !== (baseline as TopicMovePreparation).locationVersion ||
                initial.oldSectionId !== (baseline as TopicMovePreparation).oldSectionId ||
                !verifyMoveReceipt({ ...moveExpected, targetSectionId: receipt.currentSectionId, targetCategoryId: receipt.targetCategoryId }, receipt))
              throw new TopicFlagWriteRejected("stale", "causal-move-receipt-inconsistent");
            moveExpected = { ...moveExpected, oldSectionId: receipt.currentSectionId,
              oldCategoryId: receipt.targetCategoryId, locationVersion: receipt.version };
          }
          continue; // Topic Move does not change the global structure version.
        }
        if (!isStructureOperation(predecessor.op)) {
          const original = selectPreparedTopicFlag(manifest, coordinate, predecessor.op as TopicFlagWriteRequest["tool"]);
          if (!moveExpected || !original || original.topicId !== moveExpected.topicId)
            throw new TopicFlagWriteRejected("stale", "causal-move-baseline-unavailable");
          const receipt = prior.result;
          if (original.locationVersion !== (baseline as TopicMovePreparation).locationVersion ||
              original.sectionId !== (baseline as TopicMovePreparation).oldSectionId ||
              original.visibilityVersion !== (baseline as TopicMovePreparation).visibilityVersion ||
              preparedTopicHidden(original) !== (baseline as TopicMovePreparation).isHidden ||
              !exactKeys(receipt.target, ["kind","id"]) || typeof receipt.changed !== "boolean")
            throw new TopicFlagWriteRejected("stale", "causal-move-baseline-unavailable");
          if (predecessor.op === "hide_topic" || predecessor.op === "restore_topic") {
            const hidden = predecessor.op === "hide_topic", changed = hidden !== moveExpected.isHidden;
            if (!isVisibilityPreparation(original) || original.postId !== null || receipt.target.kind !== "topic" ||
                receipt.target.id !== original.topicId || receipt.changed !== changed ||
                receipt.version !== String(moveExpected.visibilityVersion + (changed ? 1 : 0)) ||
                (changed ? !isTransportUuid(receipt.eventId) : Object.hasOwn(receipt,"eventId")))
              throw new TopicFlagWriteRejected("stale", "causal-move-visibility-inconsistent");
            moveExpected = { ...moveExpected, isHidden: hidden, visibilityVersion: Number(receipt.version) };
          }
          // All remaining native topic commands preserve location and topic visibility.
          continue;
        }
        const initial = selectPreparedStructure(manifest, coordinate, predecessor.op);
        const before = initial && advanceStructurePreparation(predecessor.op, initial, effects);
        const receipt = structureReceipt(predecessor.op, prior.result);
        if (!before || !receipt || !verifyStructureReceipt(predecessor.op, before, receipt))
          throw new TopicFlagWriteRejected("stale", "causal-structure-receipt-inconsistent");
        effects.push({ op: predecessor.op, before, args: predecessor.args, receipt });
        if (moveExpected) {
          if (moveExpected.structureVersion !== before.structureVersion)
            throw new TopicFlagWriteRejected("stale", "causal-move-structure-inconsistent");
          moveExpected = { ...moveExpected, structureVersion: receipt.version };
          if (predecessor.op === "reparent_section" && receipt.changed) {
            if (moveExpected.oldSectionId === receipt.target.id) {
              if (moveExpected.oldCategoryId !== before.parentCategoryId || receipt.parentCategoryId === null)
                throw new TopicFlagWriteRejected("stale", "causal-move-parent-inconsistent");
              moveExpected = { ...moveExpected, oldCategoryId: receipt.parentCategoryId };
            }
            if (moveExpected.targetSectionId === receipt.target.id) {
              if (moveExpected.targetCategoryId !== before.parentCategoryId || receipt.parentCategoryId === null)
                throw new TopicFlagWriteRejected("stale", "causal-move-parent-inconsistent");
              moveExpected = { ...moveExpected, targetCategoryId: receipt.parentCategoryId };
            }
          }
        }
      }
      if (isMovePreparation(baseline)) {
        if (!moveExpected || (moveExpected.oldSectionId === moveExpected.targetSectionId) !== (baseline.oldSectionId === baseline.targetSectionId))
          throw new TopicFlagWriteRejected("stale", "causal-move-effect-requires-preparation");
        return moveExpected;
      }
      if (!isStructureOperation(request.tool)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
      const expected = advanceStructurePreparation(request.tool, baseline, effects);
      if (!expected) throw new TopicFlagWriteRejected("stale", "causal-structure-effect-requires-preparation");
      return expected;
    }
    let expected = baseline;
    const revisions = new Map<string | null, { initialRevisionId: string; initialLocale: string; revisionId: string; sourceLocale: string }>();
    const postVisibility = new Map<string, { initialVersion: number; initialHidden: boolean; initialRevisionId: string; version: number; hidden: boolean }>();
    let topicHidden = preparedTopicHidden(baseline);
    let originalTopicHidden = false;
    let originalTitleLocale: { initial: string; current: string } | undefined;
    const removedSignals = new Set<string>();
    const consumeSignals = (ids: string[]) => {
      ids.forEach(id => removedSignals.add(id));
      if (isSignalPreparation(expected) && removedSignals.has(expected.signalId))
        throw new TopicFlagWriteRejected("stale", "causal-signal-already-terminal");
      if (isSolutionPreparation(expected) || isModerationPreparation(expected) || isDuplicatePreparation(expected) || isSignalPreparation(expected))
        expected = { ...expected, affectedSignalIds: JSON.stringify(parseAffectedSignals(expected.affectedSignalIds)!.filter(id => !removedSignals.has(id))) };
    };
    type ModerationCausalState = { answerId: string; initialStatus: string | null; initialReason: string | null; initialKind: string | null;
      initialPosition: string; status: string | null; reason: string | null; kind: string | null; position: string };
    let moderationEffect: ModerationCausalState | undefined;
    // Only an explicitly declared dependency can supply a new flag version.
    // Other prepared fields remain exactly as inspected; no live rebase.
    for (const index of selected.after ?? []) {
      const predecessor = manifest.targets[step.targetIndex].steps[index];
      const prior = byStep.get(step.targetIndex + ":" + index);
      if (!prior || taskStepState(prior) !== "committed" || !isTopicFlagWriteTool(predecessor.op))
        throw new TopicFlagWriteRejected("conflict", "causal-receipt-unavailable");
      const receipt = prior.result;
      if (predecessor.op === "move_topic") {
        const original = selectPreparedMove(manifest, { ...step, stepIndex: index });
        const effect = isRecord(receipt) ? moveReceipt(receipt) : null;
        if (!original || !effect || !isRecord(receipt) || receipt.status !== "committed" || receipt.op !== predecessor.op ||
            receipt.commandId !== prior.commandId || receipt.requestId !== prior.id || receipt.taskId !== manifest.taskId ||
            effect.target.id !== original.topicId || effect.currentSectionId !== original.targetSectionId)
          throw new TopicFlagWriteRejected("stale", "causal-move-receipt-inconsistent");
        if (original.topicId === baseline.topicId) {
          if (original.oldSectionId !== baseline.sectionId || original.locationVersion !== baseline.locationVersion ||
              original.visibilityVersion !== baseline.visibilityVersion || original.isHidden !== preparedTopicHidden(baseline) ||
              effect.oldSectionId !== expected.sectionId || effect.visibilityVersion !== expected.visibilityVersion ||
              effect.isHidden !== topicHidden || BigInt(effect.version) !== BigInt(expected.locationVersion) + (effect.changed ? 1n : 0n))
            throw new TopicFlagWriteRejected("stale", "causal-move-receipt-inconsistent");
          expected = { ...expected, sectionId: effect.currentSectionId, locationVersion: effect.version };
        } else {
          const initial = relatedOriginal(baseline), current = relatedOriginal(expected);
          if (!initial || !current || original.topicId !== initial.id || original.locationVersion !== initial.locationVersion ||
              original.visibilityVersion !== initial.visibilityVersion || effect.visibilityVersion !== current.visibilityVersion ||
              effect.isHidden !== originalTopicHidden || current.locationVersion === null ||
              BigInt(effect.version) !== BigInt(current.locationVersion) + (effect.changed ? 1n : 0n))
            throw new TopicFlagWriteRejected("stale", "causal-move-receipt-inconsistent");
          if (isDuplicatePreparation(expected)) expected = { ...expected, originalLocationVersion: effect.version };
          else if (isSignalPreparation(expected)) expected = { ...expected, signalOriginalLocationVersion: effect.version };
          else throw new TopicFlagWriteRejected("stale", "causal-move-baseline-unavailable");
        }
        continue;
      }
      const original = selectPreparedTopicFlag(manifest, { ...step, stepIndex: index }, predecessor.op);
      if (!original || !isRecord(receipt) ||
          receipt.status !== "committed" || receipt.commandId !== prior.commandId ||
          receipt.requestId !== prior.id || receipt.taskId !== manifest.taskId || receipt.op !== predecessor.op ||
          !exactKeys(receipt.target, ["kind", "id"]) || typeof receipt.changed !== "boolean")
        throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
      if (predecessor.op === "resolve_help_signal") {
        const effect = signalReceiptEffect(receipt);
        const samePrimary = original.topicId === baseline.topicId;
        if (!isSignalPreparation(original) || !effect ||
            (samePrimary && (!sameTopicState(original, baseline) || topicHidden)) ||
            receipt.target.kind !== "help-signal" || receipt.target.id !== original.signalId ||
            effect.signalKind !== original.signalKind || effect.signalOutcome !== original.signalOutcome ||
            effect.signalEffect !== original.signalEffect || removedSignals.has(original.signalId) ||
            !sameIds(effect.supersededSignalIds, parseAffectedSignals(original.affectedSignalIds)!.filter(id => !removedSignals.has(id))))
          throw new TopicFlagWriteRejected("stale", "causal-signal-receipt-inconsistent");
        if (effect.signalEffect === "duplicate") {
          if (BigInt(effect.version) <= BigInt(original.signalDuplicatePosition))
            throw new TopicFlagWriteRejected("stale", "causal-signal-receipt-inconsistent");
          if (samePrimary && isDuplicatePreparation(expected))
            throw new TopicFlagWriteRejected("stale", "causal-duplicate-effect-requires-preparation");
          if (isSignalPreparation(expected)) {
            if (samePrimary) expected = { ...expected, signalDuplicatePosition: effect.version };
            if (expected.signalOriginalId === original.topicId)
              expected = { ...expected, signalOriginalDuplicatePosition: effect.version };
          }
        }
        if (samePrimary && effect.signalEffect === "needs-details" && isSignalPreparation(expected)) {
          if (expected.signalNeedsDetails) throw new TopicFlagWriteRejected("stale", "causal-help-state-changed");
          expected = { ...expected, signalNeedsDetails: true };
        }
        if (samePrimary && (effect.signalEffect === "needs-review" || effect.signalEffect === "outdated")) {
          const answerId = original.signalPostId, initialPosition = original.signalModerationPosition;
          if (!answerId || !initialPosition || expected.bestAnswerPostId !== answerId || !expected.isSolved)
            throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
          const previous: ModerationCausalState = moderationEffect ?? { answerId, initialStatus: original.signalModerationStatus,
            initialReason: original.signalModerationReason, initialKind: original.signalModerationReasonKind, initialPosition,
            status: original.signalModerationStatus, reason: original.signalModerationReason, kind: original.signalModerationReasonKind, position: initialPosition };
          const revised = revisions.get(answerId), visible = postVisibility.get(answerId);
          if (previous.answerId !== answerId || previous.initialPosition !== initialPosition ||
              previous.initialStatus !== original.signalModerationStatus || previous.initialReason !== original.signalModerationReason ||
              previous.initialKind !== original.signalModerationReasonKind || BigInt(effect.version) <= BigInt(previous.position) ||
              (effect.signalEffect === "needs-review" ? previous.status !== null : previous.status === "outdated") ||
              (visible && (visible.initialHidden || visible.hidden || visible.initialVersion !== original.signalPostVisibilityVersion ||
                visible.initialRevisionId !== original.signalPostRevisionId)) ||
              (revised && revised.initialRevisionId !== original.signalPostRevisionId))
            throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
          const status = effect.signalEffect, reason = status === "outdated" ? original.signalReason : null;
          if (isModerationPreparation(expected)) {
            if (expected.answerPostId !== answerId || expected.moderationStatus !== previous.status ||
                expected.moderationReason !== previous.reason || expected.moderationReasonKind !== previous.kind ||
                expected.moderationPosition !== previous.position ||
                expected.answerRevisionId !== (revised?.revisionId ?? original.signalPostRevisionId) ||
                expected.answerVisibilityVersion !== (visible?.version ?? original.signalPostVisibilityVersion))
              throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
            expected = { ...expected, moderationStatus: status, moderationReason: reason, moderationReasonKind: null, moderationPosition: effect.version };
          }
          if (isSignalPreparation(expected) && expected.signalPostId === answerId) {
            if (expected.signalModerationStatus !== previous.status || expected.signalModerationReason !== previous.reason ||
                expected.signalModerationReasonKind !== previous.kind || expected.signalModerationPosition !== previous.position ||
                expected.signalPostRevisionId !== (revised?.revisionId ?? original.signalPostRevisionId) ||
                expected.signalPostVisibilityVersion !== (visible?.version ?? original.signalPostVisibilityVersion))
              throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
            expected = { ...expected, signalModerationStatus: status, signalModerationReason: reason,
              signalModerationReasonKind: null, signalModerationPosition: effect.version };
          }
          if (isSolutionPreparation(expected)) {
            if (expected.candidatePostId === answerId) {
              if (expected.candidateModeration !== previous.status) throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
              expected = { ...expected, candidateModeration: status };
            }
            if (expected.bestAnswerPostId === answerId && expected.previousAnswerRevisionId !== null) {
              const position = expected.previousAnswerModerationPosition;
              if (expected.previousAnswerModeration !== previous.status || (position !== null && position !== previous.position))
                throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
              expected = { ...expected, previousAnswerModeration: status,
                previousAnswerModerationPosition: position === null ? null : effect.version };
            }
          }
          moderationEffect = { ...previous, status, reason, kind: null, position: effect.version };
        }
        consumeSignals([original.signalId, ...effect.supersededSignalIds]);
        continue;
      }
      if (isDuplicateWriteTool(predecessor.op)) {
        const effect = duplicateReceiptEffect(predecessor.op, receipt);
        const samePrimary = original.topicId === baseline.topicId;
        if (!isDuplicatePreparation(original) || !effect ||
            (samePrimary && !sameTopicState(original, baseline)) ||
            receipt.target.kind !== topicWriteTargetKind(predecessor.op) ||
            receipt.target.id !== (predecessor.op === "resolve_help_duplicate_appeal" ? original.pendingAppealId : original.topicId) ||
            BigInt(effect.version) <= BigInt(original.duplicatePosition) ||
            (predecessor.op !== "confirm_help_duplicate" && effect.relationshipId !== original.relationshipId) ||
            effect.appealId !== original.pendingAppealId ||
            (predecessor.op === "resolve_help_duplicate_appeal" && effect.appealOutcome !== predecessor.args.resolution) ||
            !sameIds(effect.supersededSignalIds, parseAffectedSignals(original.affectedSignalIds)!.filter(id => !removedSignals.has(id))) ||
            (samePrimary && topicHidden && predecessor.op !== "resolve_help_duplicate_appeal"))
          throw new TopicFlagWriteRejected("stale", "causal-duplicate-receipt-inconsistent");
        // A later relationship/appeal command may have a different terminal
        // effect or no longer have a target. Never silently re-explain it.
        if (samePrimary && isDuplicatePreparation(expected))
          throw new TopicFlagWriteRejected("stale", "causal-duplicate-effect-requires-preparation");
        if (isSignalPreparation(expected)) {
          if (samePrimary) expected = { ...expected, signalDuplicatePosition: effect.version };
          if (expected.signalOriginalId === original.topicId) expected = { ...expected, signalOriginalDuplicatePosition: effect.version };
        }
        consumeSignals(effect.supersededSignalIds);
        continue;
      }
      // The original topic is an explicit shared dependency of duplicate
      // confirmation/removal. These snapshots bind only its title, visibility
      // and location. A prior command on that original must not be treated
      // as a change of the primary topic's versions.
      if (original.topicId !== baseline.topicId) {
        const initial = relatedOriginal(baseline), current = relatedOriginal(expected);
        if (initial && current && original.topicId === current.id && current.titleRevisionId !== null) {
          if (original.titleRevisionId !== initial.titleRevisionId ||
              original.visibilityVersion !== initial.visibilityVersion ||
              original.locationVersion !== initial.locationVersion || preparedTopicHidden(original))
            throw new TopicFlagWriteRejected("stale", "causal-original-baseline-unavailable");
          if (predecessor.op === "correct_topic_title_locale") {
            if (!isLocalePreparation(original) || original.postId !== null || originalTopicHidden ||
                original.revisionId !== initial.titleRevisionId ||
                receipt.target.kind !== "topic" || receipt.target.id !== original.topicId ||
                typeof receipt.revisionId !== "string" || !receipt.revisionId || Object.hasOwn(receipt, "version"))
              throw new TopicFlagWriteRejected("stale", "causal-original-revision-inconsistent");
            const previous: { initial: string; current: string } = originalTitleLocale ??
              { initial: original.sourceLocale, current: original.sourceLocale };
            const locale = normalizeCorrectedSourceLocale(String(predecessor.args.sourceLocale));
            const changed = previous.current !== locale;
            if (previous.initial !== original.sourceLocale || receipt.changed !== changed ||
                (changed ? !isTransportUuid(receipt.eventId) || !isTransportUuid(receipt.revisionId) ||
                  receipt.revisionId === current.titleRevisionId
                  : Object.hasOwn(receipt, "eventId") || receipt.revisionId !== current.titleRevisionId))
              throw new TopicFlagWriteRejected("stale", "causal-original-revision-inconsistent");
            originalTitleLocale = { ...previous, current: locale };
            expected = advanceOriginal(expected, receipt.revisionId, current.visibilityVersion);
            continue;
          }
          if (predecessor.op === "hide_topic" || predecessor.op === "restore_topic") {
            if (!isVisibilityPreparation(original) || original.postId !== null || current.visibilityVersion === null ||
                original.targetVisibilityVersion !== initial.visibilityVersion || original.targetRevisionId !== initial.titleRevisionId ||
                original.targetHidden || receipt.target.kind !== "topic" || receipt.target.id !== original.topicId ||
                typeof receipt.version !== "string" || !/^(0|[1-9][0-9]{0,9})$/.test(receipt.version) ||
                Number(receipt.version) > 2147483647 || Object.hasOwn(receipt, "revisionId"))
              throw new TopicFlagWriteRejected("stale", "causal-original-visibility-inconsistent");
            const hidden = predecessor.op === "hide_topic", changed = originalTopicHidden !== hidden;
            if (receipt.changed !== changed || Number(receipt.version) !== current.visibilityVersion + (changed ? 1 : 0) ||
                (changed ? !isTransportUuid(receipt.eventId) : Object.hasOwn(receipt, "eventId")))
              throw new TopicFlagWriteRejected("stale", "causal-original-visibility-inconsistent");
            expected = advanceOriginal(expected, current.titleRevisionId, Number(receipt.version));
            originalTopicHidden = hidden;
            continue;
          }
          // Independent changes to original pin/closure do not affect the
          // prepared relationship metadata. Do not rebase other effects.
          if (isPinWriteTool(predecessor.op) || predecessor.op === "close_topic" || predecessor.op === "reopen_topic") {
            if (originalTopicHidden || receipt.target.kind !== "topic" || receipt.target.id !== original.topicId ||
                typeof receipt.version !== "string" || !/^(0|[1-9][0-9]{0,18})$/.test(receipt.version) ||
                (receipt.changed ? !isTransportUuid(receipt.eventId) : Object.hasOwn(receipt, "eventId")))
              throw new TopicFlagWriteRejected("stale", "causal-receipt-inconsistent");
            const oldVersion = isPinWriteTool(predecessor.op) ? original.pinPosition : String(original.closureVersion);
            if (receipt.changed ? BigInt(receipt.version) <= BigInt(oldVersion) : receipt.version !== oldVersion)
              throw new TopicFlagWriteRejected("stale", "causal-receipt-inconsistent");
            continue;
          }
        }
        throw new TopicFlagWriteRejected("stale", "causal-cross-topic-effect-requires-preparation");
      }
      if (!sameTopicState(original, baseline))
        throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
      if (isVisibilityWriteTool(predecessor.op)) {
        if (!isVisibilityPreparation(original) || receipt.target.kind !== (original.postId === null ? "topic" : "post") ||
            receipt.target.id !== (original.postId ?? original.topicId) || Object.hasOwn(receipt, "revisionId") ||
            typeof receipt.version !== "string" || !/^(0|[1-9][0-9]{0,9})$/.test(receipt.version) ||
            Number(receipt.version) > 2147483647)
          throw new TopicFlagWriteRejected("stale", "causal-receipt-inconsistent");
        const previous = original.postId === null
          ? { initialVersion: original.visibilityVersion, initialHidden: original.topicHidden, initialRevisionId: original.titleRevisionId,
            version: expected.visibilityVersion, hidden: topicHidden }
          : postVisibility.get(original.postId) ?? { initialVersion: original.targetVisibilityVersion,
            initialHidden: original.targetHidden, initialRevisionId: original.targetRevisionId,
            version: original.targetVisibilityVersion, hidden: original.targetHidden };
        if (previous.initialVersion !== original.targetVisibilityVersion || previous.initialHidden !== original.targetHidden ||
            previous.initialRevisionId !== original.targetRevisionId)
          throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
        const revision = revisions.get(original.postId);
        if (revision && revision.initialRevisionId !== original.targetRevisionId)
          throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
        const actualRevision = revision?.revisionId ?? original.targetRevisionId;
        const hidden = predecessor.op.startsWith("hide");
        const changed = previous.hidden !== hidden;
        const version = Number(receipt.version);
        if (receipt.changed !== changed || version !== previous.version + (changed ? 1 : 0) ||
            (changed ? !isTransportUuid(receipt.eventId) : Object.hasOwn(receipt, "eventId")))
          throw new TopicFlagWriteRejected("stale", "causal-receipt-inconsistent");
        if (original.postId === null) {
          if (expected.titleRevisionId !== actualRevision) throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
          topicHidden = hidden;
          expected = { ...expected, visibilityVersion: version };
          if (isVisibilityPreparation(expected) || isDuplicatePreparation(expected)) expected = { ...expected, topicHidden: hidden };
        } else {
          if (isLocalePreparation(expected) && expected.postId === original.postId) {
            if (expected.postVisibilityVersion !== previous.version || expected.revisionId !== actualRevision ||
                (postVisibility.get(original.postId) === undefined && previous.hidden))
              throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
            expected = { ...expected, postVisibilityVersion: version };
          }
          if (isSignalPreparation(expected) && expected.signalPostId === original.postId) {
            if (expected.signalPostVisibilityVersion !== previous.version || expected.signalPostRevisionId !== actualRevision ||
                (postVisibility.get(original.postId) === undefined && previous.hidden))
              throw new TopicFlagWriteRejected("stale", "causal-signal-baseline-unavailable");
            expected = { ...expected, signalPostVisibilityVersion: version };
          }
          if (isModerationPreparation(expected) && expected.answerPostId === original.postId) {
            if (expected.answerVisibilityVersion !== previous.version || expected.answerRevisionId !== actualRevision ||
                (postVisibility.get(original.postId) === undefined && previous.hidden))
              throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
            expected = { ...expected, answerVisibilityVersion: version };
          }
          if (isSolutionPreparation(expected)) {
            if (expected.candidatePostId === original.postId) {
              if (expected.candidateVisibilityVersion !== previous.version || expected.candidateRevisionId !== actualRevision ||
                  (postVisibility.get(original.postId) === undefined && previous.hidden))
                throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
              expected = { ...expected, candidateVisibilityVersion: version };
            }
            if (expected.bestAnswerPostId === original.postId && expected.previousAnswerRevisionId !== null) {
              if (expected.previousAnswerVisibilityVersion !== previous.version || expected.previousAnswerRevisionId !== actualRevision ||
                  (postVisibility.get(original.postId) === undefined && previous.hidden))
                throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
              expected = { ...expected, previousAnswerVisibilityVersion: version };
            }
          }
          postVisibility.set(original.postId, { ...previous, hidden, version });
        }
        if (isVisibilityPreparation(expected) && expected.postId === original.postId) {
          if (expected.targetRevisionId !== actualRevision || expected.targetVisibilityVersion !== previous.version ||
              expected.targetHidden !== previous.hidden)
            throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
          expected = { ...expected, targetHidden: hidden, targetVisibilityVersion: version };
        }
        continue;
      }
      if (topicHidden) throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
      if (isLocaleWriteTool(predecessor.op)) {
        if (!isLocalePreparation(original) || receipt.target.kind !== (original.postId === null ? "topic" : "post") ||
            receipt.target.id !== (original.postId ?? original.topicId) || Object.hasOwn(receipt, "version") ||
            typeof receipt.revisionId !== "string" || !receipt.revisionId)
          throw new TopicFlagWriteRejected("stale", "causal-receipt-inconsistent");
        const previous = revisions.get(original.postId) ?? { initialRevisionId: original.revisionId, initialLocale: original.sourceLocale,
          revisionId: original.revisionId, sourceLocale: original.sourceLocale };
        const visibility = original.postId === null ? undefined : postVisibility.get(original.postId);
        if (visibility && (visibility.initialVersion !== original.postVisibilityVersion || visibility.initialHidden ||
            visibility.initialRevisionId !== original.revisionId || visibility.hidden))
          throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
        const sourceLocale = normalizeCorrectedSourceLocale(String(predecessor.args.sourceLocale));
        const changed = previous.sourceLocale !== sourceLocale;
        if (previous.initialRevisionId !== original.revisionId || previous.initialLocale !== original.sourceLocale || receipt.changed !== changed ||
            (changed ? !isTransportUuid(receipt.eventId) || !isTransportUuid(receipt.revisionId) || receipt.revisionId === previous.revisionId
              : Object.hasOwn(receipt, "eventId") || receipt.revisionId !== previous.revisionId))
          throw new TopicFlagWriteRejected("stale", "causal-receipt-inconsistent");
        if (original.postId === null) {
          if (expected.titleRevisionId !== previous.revisionId) throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
          expected = { ...expected, titleRevisionId: receipt.revisionId };
        }
        if (isLocalePreparation(expected) && expected.postId === original.postId) {
          if (expected.revisionId !== previous.revisionId || expected.sourceLocale !== previous.sourceLocale)
            throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
          expected = { ...expected, revisionId: receipt.revisionId, sourceLocale };
        }
        if (isVisibilityPreparation(expected) && expected.postId === original.postId) {
          if (expected.targetRevisionId !== previous.revisionId || expected.targetHidden)
            throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
          expected = { ...expected, targetRevisionId: receipt.revisionId };
        }
        if (isSignalPreparation(expected) && expected.signalPostId === original.postId && original.postId !== null) {
          if (expected.signalPostRevisionId !== previous.revisionId) throw new TopicFlagWriteRejected("stale", "causal-signal-baseline-unavailable");
          expected = { ...expected, signalPostRevisionId: receipt.revisionId };
        }
        if (isModerationPreparation(expected) && expected.answerPostId === original.postId) {
          if (expected.answerRevisionId !== previous.revisionId) throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
          expected = { ...expected, answerRevisionId: receipt.revisionId };
        }
        if (isSolutionPreparation(expected) && original.postId !== null) {
          if (expected.candidatePostId === original.postId) {
            if (expected.candidateRevisionId !== previous.revisionId) throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
            expected = { ...expected, candidateRevisionId: receipt.revisionId };
          }
          if (expected.bestAnswerPostId === original.postId && expected.previousAnswerRevisionId !== null) {
            if (expected.previousAnswerRevisionId !== previous.revisionId) throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
            expected = { ...expected, previousAnswerRevisionId: receipt.revisionId };
          }
        }
        revisions.set(original.postId, { ...previous, revisionId: receipt.revisionId, sourceLocale });
        continue;
      }
      if (predecessor.op === "set_help_solution_moderation") {
        const ids = readSupersededIds(receipt.supersededSignalIds);
        if (!isModerationPreparation(original) || !ids || receipt.target.kind !== "topic" || receipt.target.id !== baseline.topicId ||
            Object.hasOwn(receipt, "revisionId") || typeof receipt.version !== "string" ||
            !/^(0|[1-9][0-9]{0,18})$/.test(receipt.version) || String(BigInt(receipt.version)) !== receipt.version ||
            BigInt(receipt.version) > 9223372036854775807n ||
            expected.bestAnswerPostId !== original.answerPostId || !expected.isSolved ||
            expected.solutionVersion !== original.solutionVersion)
          throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
        const visible = postVisibility.get(original.answerPostId), revised = revisions.get(original.answerPostId);
        if ((visible && (visible.initialHidden || visible.hidden || visible.initialVersion !== original.answerVisibilityVersion ||
              visible.initialRevisionId !== original.answerRevisionId)) ||
            (revised && revised.initialRevisionId !== original.answerRevisionId))
          throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
        const previous: ModerationCausalState = moderationEffect ?? { answerId: original.answerPostId, initialStatus: original.moderationStatus,
          initialReason: original.moderationReason, initialKind: original.moderationReasonKind, initialPosition: original.moderationPosition,
          status: original.moderationStatus, reason: original.moderationReason, kind: original.moderationReasonKind, position: original.moderationPosition };
        if (previous.answerId !== original.answerPostId || previous.initialStatus !== original.moderationStatus ||
            previous.initialReason !== original.moderationReason || previous.initialKind !== original.moderationReasonKind ||
            previous.initialPosition !== original.moderationPosition ||
            !sameIds(ids, parseAffectedSignals(original.affectedSignalIds)!.filter(id => !removedSignals.has(id))))
          throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
        const status = predecessor.args.status as HelpSolutionModerationStatus | null;
        const reason = normalizeHelpModerationReason(status, predecessor.args.outdatedReason as string | null);
        const changed = previous.status !== status || previous.reason !== reason || previous.kind !== null;
        if (receipt.changed !== (changed || ids.length > 0) ||
            (changed ? !isTransportUuid(receipt.eventId) || BigInt(receipt.version) <= BigInt(previous.position)
              : Object.hasOwn(receipt, "eventId") || receipt.version !== previous.position))
          throw new TopicFlagWriteRejected("stale", "causal-receipt-inconsistent");
        if (isModerationPreparation(expected)) {
          if (expected.answerPostId !== original.answerPostId || expected.moderationStatus !== previous.status ||
              expected.moderationReason !== previous.reason || expected.moderationReasonKind !== previous.kind ||
              expected.moderationPosition !== previous.position || expected.answerRevisionId !== (revised?.revisionId ?? original.answerRevisionId) ||
              expected.answerVisibilityVersion !== (visible?.version ?? original.answerVisibilityVersion))
            throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
          expected = { ...expected, moderationStatus: status, moderationReason: reason, moderationReasonKind: null, moderationPosition: receipt.version,
            affectedSignalIds: JSON.stringify(parseAffectedSignals(expected.affectedSignalIds)!.filter(id => !ids.includes(id))) };
        }
        if (isSignalPreparation(expected) && expected.signalPostId === original.answerPostId) {
          if (expected.signalModerationStatus !== previous.status || expected.signalModerationReason !== previous.reason ||
              expected.signalModerationReasonKind !== previous.kind || expected.signalModerationPosition !== previous.position ||
              expected.signalPostRevisionId !== (revised?.revisionId ?? original.answerRevisionId) ||
              expected.signalPostVisibilityVersion !== (visible?.version ?? original.answerVisibilityVersion))
            throw new TopicFlagWriteRejected("stale", "causal-signal-baseline-unavailable");
          expected = { ...expected, signalModerationStatus: status, signalModerationReason: reason,
            signalModerationReasonKind: null, signalModerationPosition: receipt.version };
        }
        if (isSolutionPreparation(expected)) {
          if (expected.candidatePostId === original.answerPostId) {
            if (expected.candidateModeration !== previous.status) throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
            expected = { ...expected, candidateModeration: status };
          }
          if (expected.bestAnswerPostId === original.answerPostId && expected.previousAnswerRevisionId !== null) {
            const position = expected.previousAnswerModerationPosition;
            if (expected.previousAnswerModeration !== previous.status || (position !== null && position !== previous.position))
              throw new TopicFlagWriteRejected("stale", "causal-moderation-baseline-unavailable");
            expected = { ...expected, previousAnswerModeration: status,
              previousAnswerModerationPosition: position === null ? null : receipt.version };
          }
          expected = { ...expected, affectedSignalIds: JSON.stringify(parseAffectedSignals(expected.affectedSignalIds)!.filter(id => !ids.includes(id))) };
        }
        consumeSignals(ids);
        moderationEffect = { ...previous, status, reason, kind: null, position: receipt.version };
        continue;
      }
      const solution = isSolutionWriteTool(predecessor.op);
      if (receipt.target.kind !== "topic" || receipt.target.id !== baseline.topicId || Object.hasOwn(receipt, "revisionId") ||
          (!solution && Object.hasOwn(receipt, "supersededSignalIds")) || typeof receipt.version !== "string" || !/^(0|[1-9][0-9]{0,18})$/.test(receipt.version) ||
          String(BigInt(receipt.version)) !== receipt.version || BigInt(receipt.version) > 9223372036854775807n)
        throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
      const pin = isPinWriteTool(predecessor.op);
      const post = predecessor.op === "pin_topic" || predecessor.op === "close_topic" || predecessor.op === "set_topic_solved";
      const selectedAnswer = isSolutionPreparation(original) ? original.candidatePostId : null;
      const changed = solution
        ? predecessor.op === "set_topic_solved" ? !expected.isSolved : expected.bestAnswerPostId !== selectedAnswer
        : (pin ? expected.isPinned : expected.isClosed) !== post;
      const version = pin ? expected.pinPosition : String(solution ? expected.solutionVersion : expected.closureVersion);
      if (receipt.changed !== changed || (predecessor.op === "set_topic_solved" && !changed) ||
          (changed ? (!isTransportUuid(receipt.eventId) ||
              (pin ? BigInt(receipt.version) <= BigInt(version) : BigInt(receipt.version) !== BigInt(version) + 1n))
            : (Object.hasOwn(receipt, "eventId") || receipt.version !== version)) ||
          (!pin && BigInt(receipt.version) > 2147483647n))
        throw new TopicFlagWriteRejected("stale", "causal-receipt-inconsistent");
      if (pin) expected = { ...expected, isPinned: post, pinPosition: receipt.version };
      else if (!solution) expected = { ...expected, isClosed: post, closureVersion: Number(receipt.version) };
      else {
        if (!isSolutionPreparation(original) || (predecessor.op === "set_best_answer" && !selectedAnswer))
          throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
        const superseded = readSupersededIds(receipt.supersededSignalIds);
        const explained = changed ? parseAffectedSignals(original.affectedSignalIds)!.filter(id => !removedSignals.has(id)) : [];
        if (!superseded || !sameIds(superseded, explained))
          throw new TopicFlagWriteRejected("stale", "causal-solution-receipt-inconsistent");
        if (changed) {
          if ((isModerationPreparation(expected) || (isSignalPreparation(expected) && expected.signalPostId !== null)) && predecessor.op === "set_best_answer")
            throw new TopicFlagWriteRejected("stale", "causal-help-answer-changed");
          consumeSignals(superseded);
        }
        if (isSolutionPreparation(expected) && changed) {
          if (predecessor.op === "set_best_answer" && request.tool === "set_best_answer") {
            // A new Help predecessor can introduce a different outdated
            // answer/terminal signal effect from the explained operation.
            // Do not expand that effect implicitly. Ordinary topics have
            // no Help side effects and can use the exact candidate revision.
            if (expected.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID)
              throw new TopicFlagWriteRejected("stale", "causal-help-answer-changed");
            const revisedAnswer = original.candidatePostId === null ? undefined : revisions.get(original.candidatePostId);
            if (revisedAnswer && revisedAnswer.initialRevisionId !== original.candidateRevisionId)
              throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
            const visibleAnswer = original.candidatePostId === null ? undefined : postVisibility.get(original.candidatePostId);
            if (visibleAnswer && (visibleAnswer.initialVersion !== original.candidateVisibilityVersion || visibleAnswer.initialHidden ||
                visibleAnswer.initialRevisionId !== original.candidateRevisionId || visibleAnswer.hidden))
              throw new TopicFlagWriteRejected("stale", "causal-baseline-unavailable");
            expected = { ...expected, previousAnswerRevisionId: revisedAnswer?.revisionId ?? original.candidateRevisionId,
              previousAnswerVisibilityVersion: visibleAnswer?.version ?? original.candidateVisibilityVersion,
              previousAnswerModeration: original.candidateModeration };
          }
        }
        expected = predecessor.op === "set_topic_solved"
          ? { ...expected, isSolved: true, solutionVersion: Number(receipt.version) }
          : { ...expected, bestAnswerPostId: selectedAnswer, solutionVersion: Number(receipt.version) };
      }
    }
    if ((isDuplicatePreparation(expected) || isSignalPreparation(expected)) && originalTopicHidden)
      throw new TopicFlagWriteRejected("stale", "causal-original-hidden");
    return expected;
  }

  /** A replay alias is only an idempotency tombstone, never a delivery.
   * A new live binding of the exact same Owner/integration may reconcile a
   * finished minimal write receipt, never a read payload or an old command. */
  private async withStatusRequest<T>(id: string, expected: ForumControlGrant,
    work: (row: OverviewRequestRow, grant: ForumControlGrant) => Promise<T>,
    allowReboundWrite = false, scope: ForumControlScope = readScope): Promise<T | null> {
    return this.transaction(async () => {
      const first = await this.row(id);
      if (!first) return null;
      const existing = first.replayOf ? await this.row(first.replayOf) : first;
      if (!existing || existing.replayOf || (first.replayOf && (!existing.commandId ||
          first.grantId !== existing.grantId || first.ownerId !== existing.ownerId ||
          first.sessionId !== existing.sessionId || first.tool !== existing.tool))) return null;
      const grant = await this.lockedGrant(expected.id, expected.userId, expected.sessionId, scope);
      if (!sameGrant(existing, grant)) {
        if (!allowReboundWrite || !existing.commandId || !existing.finishedAt || existing.receiptExpired ||
            existing.ownerId !== grant.userId) return null;
        const old = await loadForumControlGrant(this.db, existing.grantId);
        if (!old || old.userId !== existing.ownerId || old.sessionId !== existing.sessionId ||
            old.clientId !== grant.clientId || old.issuer !== grant.issuer || old.resource !== grant.resource ||
            old.repositoryId !== grant.repositoryId) return null;
      }
      const row = await this.row(existing.id, true);
      if (!row || row.replayOf || row.grantId !== existing.grantId || row.digest !== existing.digest ||
          row.ownerId !== existing.ownerId || row.sessionId !== existing.sessionId ||
          row.commandId !== existing.commandId || row.taskId !== existing.taskId ||
          row.targetIndex !== existing.targetIndex || row.stepIndex !== existing.stepIndex) return null;
      await this.admitCommandStatus(row, grant);
      return work(row, grant);
    });
  }

  // Bounded opportunistic retention. Expiry gates issuance even when cleanup
  // has not run yet. Keep minimal correlation/digest after payload removal.
  private async prune(): Promise<void> {
    await this.db.query("delete from forum_control_budget where window_start in (select window_start from forum_control_budget " +
      "where window_start<clock_timestamp()-interval '32 days' order by window_start limit 64 for update skip locked)");
    await this.db.query("update forum_control_request set result=null where id in (" +
      "select id from forum_control_request where expires_at<=clock_timestamp() and result is not null and command_id is null " +
      "order by expires_at limit 64 for update skip locked)");
    await this.db.query("update forum_control_request set input=null where id in (" +
      "select id from forum_control_request where expires_at<=clock_timestamp() and input is not null " +
      "and not (command_id is not null and finished_at is null) " +
      "order by expires_at limit 64 for update skip locked)");
    // After execution TTL retain only the attempted identity and existing
    // operation-specific admission metadata until a negative receipt closes
    // the command (or the ordinary receipt retention window ends).
    await this.db.query("update forum_control_request set input=jsonb_strip_nulls(jsonb_build_object(" +
      "'attemptedTarget',input->'attemptedTarget','signalKind',input->'signalKind','moveVisibility',input->'moveVisibility')) where id in (" +
      "select id from forum_control_request where expires_at<=clock_timestamp() " +
      "and command_id is not null and finished_at is null and input ? 'manifestDigest' " +
      "order by expires_at limit 64 for update skip locked)");
    await this.db.query("update forum_control_request set artifact=null where id in (" +
      "select id from forum_control_request where artifact_expires_at<=clock_timestamp() and artifact is not null " +
      "order by artifact_expires_at limit 64 for update skip locked)");
    await this.db.query("delete from forum_control_request where id in (" +
      "select id from forum_control_request where expires_at<=clock_timestamp()-interval '30 days' " +
      "order by expires_at limit 64 for update skip locked)");
  }

  /** expected comes from authenticated provider introspection and the native
   * access-token/grant admission. Never construct it from the wire request. */
  async register(request: ReadTransportRequest, expected: ForumControlGrant): Promise<OverviewRequestRow> {
    if (!isReadTransportRequest(request)) throw new ForumControlDenied();
    const digest = await readRequestDigest(request);
    return this.transaction(async () => {
      const grant = await this.lockedGrant(expected.id, expected.userId, expected.sessionId);
      await this.prune();
      // Freeze the observation kind under the same live grant lock as
      // command registration. Replays keep the original kind and digest.
      await this.db.query("insert into forum_control_request(id,request_ref,receipt_ref,grant_id,owner_id,session_id,digest,created_at,expires_at,tool,input,outcome_code) " +
        "select $1,$2,$3,$4,$5,$6,$7,t,t+interval '5 minutes',$8,$9::jsonb," +
        "case when $8='read_task_status' and exists(select 1 from forum_control_request where task_id=$10::uuid " +
        "and command_id is not null and replay_of is null) then 'task-progress-observation' else $11 end " +
        "from (select clock_timestamp() t) time on conflict(id) do nothing",
        [request.requestId, crypto.randomUUID(), crypto.randomUUID(), grant.id, grant.userId, grant.sessionId, digest, request.tool,
          JSON.stringify(request.arguments), request.tool === "read_task_status" ? request.arguments.taskId : null, requestPublicationReady]);
      const row = await this.row(request.requestId, true);
      if (!row || !sameGrant(row, grant)) throw new ForumControlDenied();
      if (row.commandId || row.replayOf || row.digest !== digest) throw new RequestIdConflict();
      return row;
    });
  }

  /** The validated manifest owns the attempted target. For a createdBy
   * reference use only the already committed canonical producer command ID:
   * the native role/measure creation uses that ID, not a result-supplied ID.
   * This is correlation only; causal effect validation remains at execution. */
  private async attemptedTarget(manifest: PreparedManifest, request: TopicFlagWriteRequest,
    grant: ForumControlGrant): Promise<AttemptedTarget> {
    const coordinate = request.arguments;
    const step = manifest.targets[coordinate.targetIndex].steps[coordinate.stepIndex];
    const tool = request.tool;
    const kind = attemptedTargetKind(tool);
    let id = step.target.id;
    const reference = createdIdReference(tool, step.args);
    if (reference && (kind === "role" || kind === "measure")) {
      const index = manifest.targets[coordinate.targetIndex].steps.findIndex(candidate =>
        candidate.inspectionId === reference.inspectionId && candidate.op === reference.producer);
      const prior = index >= 0 && index < coordinate.stepIndex
        ? await this.command({ ...coordinate, stepIndex: index }) : null;
      if (!prior || !sameGrant(prior, grant) || prior.manifestDigest !== manifest.digest ||
          prior.taskMode !== manifest.mode || prior.tool !== reference.producer ||
          prior.outcome !== "committed" || !prior.finishedAt || !isTransportUuid(prior.commandId))
        throw new TopicFlagWriteRejected("conflict", "created-target-predecessor-unavailable");
      id = prior.commandId;
    }
    const target = readAttemptedTarget(tool, { kind, id });
    if (!target) throw new TopicFlagWriteRejected("conflict", "prepared-step-mismatch");
    return target;
  }

  /** Minimal identity from the original, still-admissible preparation; never
   * inspect an unverified result or resolve a created object from a command ID. */
  private async preparedDisplayTarget(manifest: PreparedManifest, step: WriteStepInput,
    grant: ForumControlGrant): Promise<PlannedTarget | undefined> {
    const selected = manifest.targets[step.targetIndex]?.steps[step.stepIndex];
    if (!selected) return;
    const { op, args } = selected;
    const account = isAccountWriteTool(op);
    const complaint = isComplaintWriteTool(op);
    const baseline = account || complaint ? null : selectPreparedCommand(manifest, step, op);
    if (account ? !selectPreparedAccount(manifest, step, op) :
      complaint ? !selectPreparedComplaint(manifest, step, op) : !baseline) return;
    const signalKind = baseline && !isStructurePreparation(baseline) && !isMovePreparation(baseline) &&
      isSignalPreparation(baseline) ? baseline.signalKind : undefined;
    if (op === "resolve_help_signal" && !signalKind) return;
    if (!await effectivePermission(this.db, grant.userId, topicFlagPermission(op, signalKind), this.binding.ownerUserId)) return;

    // The planned snapshot can predate a visibility change. Check current
    // visibility of a topic/post before disclosing its frozen identity.
    if (typeof args.topicId === "string") {
      const visibility = (await this.db.query<{ hidden: boolean }>(
        selected.target.kind === "post"
          ? "select t.is_hidden or p.is_hidden as hidden from forum_topics t join forum_posts p on p.topic_id=t.id where t.id=$1 and p.id=$2"
          : "select is_hidden as hidden from forum_topics where id=$1",
        selected.target.kind === "post" ? [args.topicId, selected.target.id] : [args.topicId])).rows[0];
      const plannedHiddenMove = baseline && isMovePreparation(baseline) && moveRequiresVisibility(manifest, step, baseline);
      if (!visibility || ((visibility.hidden || plannedHiddenMove) && op !== "resolve_help_duplicate_appeal" &&
          !await effectivePermission(this.db, grant.userId, "forum.content.visibility.manage", this.binding.ownerUserId))) return;
    }
    const reference = createdIdReference(op, args);
    const kind = attemptedTargetKind(op);
    if (reference && (kind === "role" || kind === "measure")) return { kind, inspectionId: reference.inspectionId };
    return readAttemptedTarget(op, selected.target) ?? undefined;
  }

  /** Used for a nonreceipt write observation, not receipt revalidation. */
  async inspectPreparedWriteIdentity(request: Pick<TopicFlagWriteRequest, "tool" | "arguments">,
    expected: ForumControlGrant, scope: ForumControlScope): Promise<PlannedTarget | undefined> {
    return this.transaction(async () => {
      const grant = await this.lockedGrant(expected.id, expected.userId, expected.sessionId, scope);
      const step = request.arguments;
      const saved = await this.readArtifact(step.taskId, grant);
      const manifest = saved?.tool === "prepare_task" ? await readPreparedTask(saved.artifact, grant.id, step.taskId) : null;
      if (!manifest || manifest.targets[step.targetIndex]?.steps[step.stepIndex]?.op !== request.tool) return;
      return this.preparedDisplayTarget(manifest, step, grant);
    });
  }

  /** A unique durable task coordinate owns the canonical command and its
   * first request ID. A single task retains the Stage D commandId=taskId
   * convention; other steps allocate their own ID. Later transport UUIDs are aliases,
   * not deliveries or new attempts. */
  async registerWrite(request: TopicFlagWriteRequest, expected: ForumControlGrant): Promise<OverviewRequestRow> {
    if (!isTopicFlagWriteRequest(request)) throw new ForumControlDenied();
    const digest = await readRequestDigest(request);
    const step = request.arguments;
    return this.transaction(async () => {
      const grant = await this.lockedGrant(expected.id, expected.userId, expected.sessionId, writeScope);
      await this.prune();
      const previous = await this.row(request.requestId, true);
      if (previous) {
        if (!sameGrant(previous, grant)) throw new ForumControlDenied();
        if (previous.digest !== digest) throw new RequestIdConflict();
        const canonical = previous.replayOf ? await this.row(previous.replayOf, true) : previous;
        if (!canonical || !sameGrant(canonical, grant) ||
            !sameStep(canonical, step) || canonical.tool !== request.tool) throw new RequestIdConflict();
        await this.admitCommandStatus(canonical, grant);
        return canonical;
      }
      let canonical = await this.command(step);
      if (!canonical) {
        const saved = await this.readArtifact(step.taskId, grant);
        if (!saved || saved.tool !== "prepare_task") throw new TopicFlagWriteRejected("denied", "prepared-task-unavailable");
        const manifest = await readPreparedTask(saved.artifact, grant.id, step.taskId);
        if (!manifest) throw new TopicFlagWriteRejected("conflict", "prepared-step-mismatch");
        if (isComplaintWriteTool(request.tool)) {
          if (!selectPreparedComplaint(manifest, step, request.tool)) throw new TopicFlagWriteRejected("conflict", "prepared-step-mismatch");
          await this.orderedCommands(manifest, request, grant);
        }
        const baseline = isComplaintWriteTool(request.tool) ? null : isAccountWriteTool(request.tool)
          ? (await this.orderedAccountBaseline(manifest, request, grant), null)
          : await this.orderedTopicFlagBaseline(manifest, request, grant);
        const signalKind = baseline && !isStructurePreparation(baseline) && !isMovePreparation(baseline) && isSignalPreparation(baseline) ? baseline.signalKind : undefined;
        const moveVisibility = baseline && isMovePreparation(baseline) ? moveRequiresVisibility(manifest, step, baseline) : undefined;
        const commandId = manifest.mode === "single" ? step.taskId : crypto.randomUUID();
        const attemptedTarget = await this.attemptedTarget(manifest, request, grant);
        await this.db.query("insert into forum_control_request(id,request_ref,receipt_ref,grant_id,owner_id,session_id,digest,created_at,expires_at,tool,input,command_id,task_id,target_index,step_index,manifest_digest,task_mode,outcome_code) " +
          "select $1,$2,$3,$4,$5,$6,$7,t,t+interval '5 minutes',$8,$9::jsonb,$10,$11,$12,$13,$14,$15,$16 from (select clock_timestamp() t) time " +
          "on conflict do nothing", [request.requestId, crypto.randomUUID(), crypto.randomUUID(), grant.id, grant.userId,
          grant.sessionId, digest, request.tool, JSON.stringify({ ...step, manifestDigest: manifest.digest, attemptedTarget, ...(signalKind ? { signalKind } : {}), ...(moveVisibility !== undefined ? { moveVisibility } : {}) }),
          commandId, step.taskId, step.targetIndex, step.stepIndex, manifest.digest, manifest.mode, requestPublicationReady]);
        canonical = await this.command(step);
      }
      if (!canonical || !sameGrant(canonical, grant)) throw new ForumControlDenied();
      if (!sameStep(canonical, step) || canonical.tool !== request.tool) throw new RequestIdConflict();
      await this.admitCommandStatus(canonical, grant);
      if (canonical.id !== request.requestId) {
        // Store the alias even though no second GitHub message is registered.
        // A changed digest with the same transport ID remains a conflict.
        await this.db.query("insert into forum_control_request(id,request_ref,receipt_ref,grant_id,owner_id,session_id,digest,created_at,expires_at,tool,replay_of) " +
          "values ($1,$2,$3,$4,$5,$6,$7,clock_timestamp(),$8,$9,$10) on conflict(id) do nothing",
          [request.requestId, crypto.randomUUID(), crypto.randomUUID(), grant.id, grant.userId, grant.sessionId,
          digest, canonical.expiresAt, request.tool, canonical.id]);
        const alias = await this.row(request.requestId, true);
        if (!alias || !sameGrant(alias, grant)) throw new ForumControlDenied();
        if (alias.digest !== digest || alias.replayOf !== canonical.id) throw new RequestIdConflict();
      } else if (canonical.digest !== digest) throw new RequestIdConflict();
      return canonical;
    });
  }

  private async transitionRequestPublication(id: string, expected: ForumControlGrant, requestRef: string,
    previous: string | null, next: string): Promise<boolean> {
    return await this.withRequest(id, expected, async (row, grant) => {
      if (row.code !== previous || row.requestRef !== requestRef || isTaskProgressObservation(row) ||
          row.expired || row.acceptedAt || row.startedAt || row.finishedAt) return false;
      if (row.commandId) await this.admitCommandStatus(row, grant);
      const written = await this.db.query("update forum_control_request set outcome_code=$4 " +
        "where id=$1 and request_ref=$2 and outcome_code is not distinct from $3 and replay_of is null and accepted_at is null " +
        "and started_at is null and finished_at is null and expires_at>clock_timestamp() returning id",
        [id, requestRef, previous, next]);
      return written.rowCount === 1;
    }, true) ?? false;
  }

  /** Acknowledge the irreversible reservation before invoking the comment POST.
   * A crash or a lost commit ACK at this boundary is conservatively uncertain. */
  reserveRequestPublication(id: string, expected: ForumControlGrant, requestRef: string): Promise<boolean> {
    return this.transitionRequestPublication(id, expected, requestRef, requestPublicationReady, requestPublicationUnconfirmed);
  }

  /** Positive App comment evidence is observational, never a claim. */
  confirmRequestPublication(id: string, expected: ForumControlGrant, requestRef: string,
    previous: typeof requestPublicationUnconfirmed | null = requestPublicationUnconfirmed): Promise<boolean> {
    return this.transitionRequestPublication(id, expected, requestRef, previous, requestPublicationObserved);
  }

  /** Called only after the raw webhook signature and all inbox identities have
   * been verified. No issue text can supply an actor, arguments, or create a row. */
  accept(delivery: VerifiedRequestDelivery): Promise<OverviewRequestRow | null> {
    if (delivery.envelope.version !== 1 || delivery.envelope.kind !== "request" ||
        !isTransportUuid(delivery.envelope.ref) || !validCommentId(delivery.commentId)) return Promise.resolve(null);
    return this.withRequest(delivery.envelope.requestId, undefined, async row => {
      if (isTaskProgressObservation(row) || row.requestRef !== delivery.envelope.ref || row.expired) return null;
      if (!row.acceptedAt) {
        await this.db.query("update forum_control_request set accepted_at=clock_timestamp(),request_comment_id=$2 " +
          "where id=$1 and accepted_at is null and expires_at>clock_timestamp()", [row.id, delivery.commentId]);
      }
      const accepted = await this.row(row.id);
      return accepted?.acceptedAt && !accepted.expired ? accepted : null;
    }, true);
  }

  /** Reserve at most one optional workflow before external IO. A lost
   * dispatch ACK spends this reservation; never dispatch it again. */
  async reserveRecovery(id: string, expected: ForumControlGrant, commentId: string, dailyLimit: number): Promise<boolean> {
    if (!validCommentId(commentId)) return false;
    const notReserved = new Error("Forum control request no longer eligible for recovery reservation");
    try {
      return await this.withRequest(id, expected, async row => {
        if (isTaskProgressObservation(row) || row.expired || row.startedAt || row.finishedAt) return false;
        // Use the authoritative database clock, after acquiring the request lock.
        const reserved = (await this.db.query<{ recovery_reserved_at: Date | null; grace_elapsed: boolean }>(
          "select recovery_reserved_at,created_at<=clock_timestamp()-interval '2 seconds' as grace_elapsed from forum_control_request where id=$1", [row.id])).rows[0];
        if (!reserved?.grace_elapsed || reserved.recovery_reserved_at || !await debitControlBudget(this.db, "recovery", dailyLimit)) return false;
        // The debit may have waited on the account-window row. Stamp and test
        // the same fresh instant at the write, not the pre-debit snapshot.
        const written = await this.db.query("with recovery_clock as materialized (select clock_timestamp() as observed_at) " +
          "update forum_control_request set recovery_reserved_at=recovery_clock.observed_at,recovery_comment_id=$2 " +
          "from recovery_clock where id=$1 and recovery_reserved_at is null and started_at is null and finished_at is null " +
          "and expires_at>recovery_clock.observed_at returning id", [row.id, commentId]);
        if (written.rowCount !== 1) throw notReserved;
        return true;
      }, true) ?? false;
    } catch (error) {
      // The transaction rethrows the same error only after proven rollback
      // of the provisional debit. Do not suppress uncertain rollback/commit.
      if (error === notReserved) return false;
      throw error;
    }
  }

  /** OIDC proves the runner; only a prior owner-bound reservation and an
   * independently verified App comment can recover the original delivery. */
  async acceptRecovery(delivery: VerifiedRequestDelivery): Promise<OverviewRequestRow | null> {
    if (delivery.envelope.version !== 1 || delivery.envelope.kind !== "request" ||
        !isTransportUuid(delivery.envelope.ref) || !validCommentId(delivery.commentId)) return null;
    return this.withRequest(delivery.envelope.requestId, undefined, async row => {
      const reservation = (await this.db.query("select recovery_reserved_at,recovery_comment_id from forum_control_request where id=$1", [row.id])).rows[0];
      if (isTaskProgressObservation(row) || !reservation?.recovery_reserved_at || reservation.recovery_comment_id !== delivery.commentId || row.expired ||
          row.startedAt || row.finishedAt || row.requestRef !== delivery.envelope.ref) return null;
      if (!row.acceptedAt) {
        const written = await this.db.query("with recovery_clock as materialized (select clock_timestamp() as observed_at) " +
          "update forum_control_request set accepted_at=recovery_clock.observed_at,request_comment_id=$2 " +
          "from recovery_clock where id=$1 and accepted_at is null and started_at is null and finished_at is null " +
          "and expires_at>recovery_clock.observed_at returning id", [row.id, delivery.commentId]);
        if (written.rowCount !== 1) return null;
      }
      const accepted = await this.row(row.id);
      return accepted?.acceptedAt && !accepted.expired ? accepted : null;
    }, true);
  }

  /** The single durable claim. Never reset started_at after an uncertain ACK.
   * Repeated webhook deliveries may observe, but cannot claim it a second time. */
  claim(id: string): Promise<OverviewRequestRow | null> {
    return this.withRequest(id, undefined, async row => {
      if (isTaskProgressObservation(row) || row.expired || !row.acceptedAt || row.startedAt || row.finishedAt) return null;
      const result = await this.db.query<OverviewRequestRow>(
        "update forum_control_request set started_at=clock_timestamp() where id=$1 and accepted_at is not null " +
        "and started_at is null and finished_at is null and expires_at>clock_timestamp() returning " + projection, [id]);
      return result.rows[0] ?? null;
    }, true);
  }

  private async requestInput(row: OverviewRequestRow): Promise<ReadTransportRequest> {
    const input = (await this.db.query<{ input: unknown }>("select input from forum_control_request where id=$1", [row.id])).rows[0]?.input;
    const request = { version: 1, tool: row.tool, requestId: row.id,
      arguments: input ?? (row.tool === "read_admin_overview" ? {} : null) };
    if (!isReadTransportRequest(request)) throw new Error("Invalid saved forum control request");
    return request;
  }

  /** Retrieve only the immutable observation input with fresh live admission.
   * No reader/dispatcher is invoked, and no private task payload is stored. */
  readTaskObservation(id: string, expected: ForumControlGrant): Promise<ReadTransportRequest | null> {
    return this.withRequest(id, expected, async row => {
      if (!isTaskProgressObservation(row) || row.expired || row.acceptedAt || row.startedAt || row.finishedAt) return null;
      const request = await this.requestInput(row);
      if (row.digest !== await readRequestDigest(request)) return null;
      return request;
    });
  }

  /** Canonical reads may acquire their own native locks. Release account,
   * session and request locks before opening those reader transactions. The
   * saved outcome is gated again by the same live delegation at completion. */
  readClaimed(id: string): Promise<{ grant: ForumControlGrant; request: ReadTransportRequest } | null> {
    return this.withRequest(id, undefined, async (row, grant) => {
      if (row.commandId || row.expired || !row.startedAt || row.finishedAt) return null;
      return { grant, request: await this.requestInput(row) };
    });
  }

  /** Only the successful claimant calls this, once. The canonical reader runs
   * under fresh delegation locks; no external HTTP call belongs in read().
   * Bounded, classified read failures and size rejections can be terminal
   * with no projection. A lost acknowledgement never permits a second claim. */
  completeOverview(id: string, read: (grant: ForumControlGrant, request: ReadTransportRequest) => Promise<OverviewOutcome>): Promise<OverviewRequestRow | null> {
    return this.withRequest(id, undefined, async (row, grant) => {
      if (row.commandId || row.expired || !row.startedAt || row.finishedAt) return null;
      let outcome = await read(grant, await this.requestInput(row));
      let result: string | null = null;
      let artifact: { id: string; data: Record<string, unknown> } | undefined;
      let artifactJson: string | null = null;
      if (outcome.status === "read-ok") {
        if (!isRecord(outcome.result)) throw new Error("Invalid canonical overview result");
        result = JSON.stringify(outcome.result);
        artifact = outcome.artifact;
        artifactJson = artifact ? JSON.stringify(artifact.data) : null;
        const resultTooLarge = new TextEncoder().encode(result).byteLength > readResultByteLimit;
        const artifactLimit = row.tool === "prepare_task" ? preparedTaskArtifactByteLimit : readArtifactByteLimit;
        const artifactTooLarge = artifactJson !== null &&
          new TextEncoder().encode(artifactJson).byteLength > artifactLimit;
        if (resultTooLarge || artifactTooLarge) {
          // This is a known local read/preparation rejection, NOT an
          // uncertain domain effect. Close the claimed request atomically
          // without publishing a usable partial task or retaining its data.
          outcome = { status: "conflict", code: artifactTooLarge ? "artifact-too-large" : "result-too-large" };
          result = null;
          artifact = undefined;
          artifactJson = null;
        }
      }
      const saved = await this.db.query<OverviewRequestRow>(
        "update forum_control_request set finished_at=clock_timestamp(),outcome=$2,result=$3::jsonb,outcome_code=$4," +
        "artifact_id=$5,artifact=$6::jsonb,artifact_expires_at=case when $5::uuid is null then null else clock_timestamp()+interval '24 hours' end " +
        "where id=$1 and started_at is not null and finished_at is null and expires_at>clock_timestamp() returning " + projection,
        [id, outcome.status, result, outcome.code ?? null, artifact?.id ?? null, artifactJson]);
      return saved.rows[0] ?? null;
    });
  }

  private sameClaim(row: OverviewRequestRow | null, claimed: OverviewRequestRow): row is OverviewRequestRow {
    return !!row && !row.replayOf && !!row.commandId && row.commandId === claimed.commandId &&
      row.taskId !== null && row.taskId === claimed.taskId && row.targetIndex !== null &&
      row.targetIndex === claimed.targetIndex && row.stepIndex !== null && row.stepIndex === claimed.stepIndex &&
      row.manifestDigest === claimed.manifestDigest && row.taskMode === claimed.taskMode &&
      row.id === claimed.id && row.digest === claimed.digest && row.tool === claimed.tool &&
      row.grantId === claimed.grantId && row.ownerId === claimed.ownerId && row.sessionId === claimed.sessionId &&
      row.attempt === 1 && claimed.attempt === 1 && !!row.acceptedAt && !!row.startedAt &&
      row.startedAt.getTime() === claimed.startedAt?.getTime() && !row.finishedAt;
  }

  private async writeInput(row: OverviewRequestRow): Promise<{ request: TopicFlagWriteRequest; manifestDigest: string; signalKind?: HelpSignalKind; moveVisibility?: boolean }> {
    const input = (await this.db.query<{ input: unknown }>("select input from forum_control_request where id=$1", [row.id])).rows[0]?.input;
    if (!exactKeys(input, ["taskId", "targetIndex", "stepIndex", "manifestDigest", "attemptedTarget", ...(row.tool === "resolve_help_signal" ? ["signalKind"] : row.tool === "move_topic" ? ["moveVisibility"] : [])]) ||
        !isTopicFlagWriteTool(row.tool) || !readAttemptedTarget(row.tool, input.attemptedTarget) ||
        (row.tool === "move_topic" && typeof input.moveVisibility !== "boolean") ||
        (row.tool === "resolve_help_signal" && !isHelpSignalKind(input.signalKind)) ||
        typeof input.manifestDigest !== "string" || input.manifestDigest.length !== 64 || !/^[0-9a-f]{64}$/.test(input.manifestDigest))
      throw new TopicFlagWriteRejected("stale", "saved-command-unavailable");
    const request = { version: 1, tool: row.tool, requestId: row.id,
      arguments: { taskId: input.taskId, targetIndex: input.targetIndex, stepIndex: input.stepIndex } };
    if (!isTopicFlagWriteRequest(request) || !sameStep(row, request.arguments) ||
        (row.manifestDigest !== null && row.manifestDigest !== input.manifestDigest) ||
        row.digest !== await readRequestDigest(request)) throw new TopicFlagWriteRejected("stale", "saved-command-unavailable");
    return { request, manifestDigest: input.manifestDigest, ...(isHelpSignalKind(input.signalKind) ? { signalKind: input.signalKind } : {}), ...(typeof input.moveVisibility === "boolean" ? { moveVisibility: input.moveVisibility } : {}) };
  }

  private async writeReceipt(claimed: OverviewRequestRow, status: WriteTerminalStatus, code: string,
    fields: { noteId?: string; decisionId?: string; decisionOutcome?: "confirmed" | "not-confirmed"; effectiveOutcome?: "confirmed" | "not-confirmed"; notificationCount?: number; accountPosition?: string; deactivatedAt?: string; retainAtLeastUntil?: string; target?: { kind: "complaint-case" | "complaint-appeal" | "complaint-priority-settings" | "role" | "user" | "measure" | "measure-appeal" | "registration-settings" | "topic" | "post" | "help-duplicate-appeal" | "help-signal" | "category" | "section"; id: string }; changed?: boolean; eventId?: string; version?: string; revisionId?: string; supersededSignalIds?: string[]; relationshipId?: string | null; appealId?: string | null; appealOutcome?: HelpDuplicateAppealResolution | "moot" | "upheld" | "overturned" | null; signalKind?: HelpSignalKind; signalOutcome?: HelpSignalTerminalOutcome; signalEffect?: HelpSignalReviewEffect; sortPosition?: string; parentCategoryId?: string | null; neighborId?: string | null; neighborPosition?: string | null; structureVersion?: string; oldSectionId?: string; currentSectionId?: string; oldCategoryId?: string; targetCategoryId?: string; visibilityVersion?: number; isHidden?: boolean } = {}): Promise<OverviewRequestRow | null> {
    if (!claimed.taskId || !claimed.commandId || claimed.targetIndex === null || claimed.stepIndex === null) return null;
    const signalKind = await this.storedSignalKind(claimed);
    const moveVisibility = await this.storedMoveVisibility(claimed);
    if (fields.isHidden === true && moveVisibility !== true) throw new Error("Missing hidden Move admission");
    if (fields.signalKind !== undefined && fields.signalKind !== signalKind) throw new Error("Canonical signal kind changed");
    let attemptedTarget: AttemptedTarget | undefined;
    if (status !== "committed") {
      const raw = (await this.db.query<{ target: unknown }>(
        "select input->'attemptedTarget' as target from forum_control_request where id=$1", [claimed.id])).rows[0]?.target;
      const target = isTopicFlagWriteTool(claimed.tool) ? readAttemptedTarget(claimed.tool, raw) : null;
      if (!target) throw new Error("Missing canonical attempted target");
      attemptedTarget = target;
    }
    const result = { requestId: claimed.id, taskId: claimed.taskId, commandId: claimed.commandId,
      op: claimed.tool, status, code, ...fields, ...(attemptedTarget ? { attemptedTarget } : {}), ...(signalKind ? { signalKind } : {}), ...(moveVisibility !== undefined ? { moveVisibility } : {}) };
    return (await this.db.query<OverviewRequestRow>(
      "update forum_control_request set finished_at=clock_timestamp(),outcome=$2,outcome_code=$3,result=$4::jsonb,input=null " +
      "where id=$1 and command_id=$5 and replay_of is null and accepted_at is not null and started_at is not null " +
      "and finished_at is null " + (status === "committed" ? "and expires_at>clock_timestamp() " : "") +
      "returning " + projection, [claimed.id, status, code, JSON.stringify(result), claimed.commandId])).rows[0] ?? null;
  }

  /** Only a successful durable claimant can enter. Use exactly the native
   * connection which owns BEGIN/COMMIT; Drizzle executes queries on that
   * Client without opening a nested transaction. Topic lock comes FIRST,
   * matching the existing web writer, then account/session/grant/request.
   * The last UPDATE records the command receipt AND durable task-step progress.
   * Any failure after the domain effect/History rolls the entire tx back. */
  async completeTopicFlag(claimed: OverviewRequestRow, client: Client): Promise<OverviewRequestRow | null> {
    this.lifecycle.assertConnection(client);
    if (!claimed.commandId || claimed.replayOf || !claimed.startedAt || claimed.finishedAt ||
        !isTopicFlagWriteTool(claimed.tool)) return null;
    try {
      return await this.transaction(async () => {
        await this.db.query("set transaction isolation level read committed");
        const initial = await this.row(claimed.id);
        if (!this.sameClaim(initial, claimed)) return null;
        if (initial.expired) throw new TopicFlagWriteRejected("stale", "delivery-expired");
        const { request, manifestDigest, signalKind, moveVisibility } = await this.writeInput(initial);
        // A non-locking lookup only locates the native topic lock. The
        // immutable preparation and live delegation are checked again below.
        const artifact = (await this.db.query<{ artifact: unknown }>(
          "select artifact from forum_control_request where artifact_id=$1 and grant_id=$2 and owner_id=$3 and session_id=$4 " +
          "and tool='prepare_task' and outcome='read-ok' and receipt_comment_id is not null and artifact_expires_at>clock_timestamp()",
          [request.arguments.taskId, initial.grantId, initial.ownerId, initial.sessionId])).rows[0]?.artifact;
        const manifest = isRecord(artifact) && artifact.digest === manifestDigest
          ? await readPreparedTask(artifact, initial.grantId, request.arguments.taskId) : null;
        if (isComplaintWriteTool(request.tool)) {
          if (!manifest) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          const op = request.tool;
          const selected = manifest.targets[request.arguments.targetIndex]?.steps[request.arguments.stepIndex];
          const frozen = selectPreparedComplaint(manifest, request.arguments, op);
          if (!selected || !frozen) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          const rows = (await this.db.query<TaskCommandRow>("select " + projection + ",result from forum_control_request where task_id=$1 and command_id is not null and replay_of is null", [manifest.taskId])).rows;
          const before = await this.complaintBaseline(manifest, request, rows, frozen);
          let admitted = false;
          const applied = await applyComplaintCommand(client, initial.ownerId, this.binding.ownerUserId, op, selected.args, initial.commandId!, before, async () => {
            const grant = await this.lockedGrant(initial.grantId, initial.ownerId, initial.sessionId, writeScope);
            const locked = await this.row(initial.id, true);
            if (!this.sameClaim(locked, claimed)) throw new TopicFlagWriteRejected("conflict", "claim-closed");
            if (locked.expired) throw new TopicFlagWriteRejected("stale", "delivery-expired");
            if (locked.code === "write-unconfirmed") throw new TopicFlagWriteRejected("not-committed", "uncertain-attempt-closed");
            const current = await this.writeInput(locked);
            const saved = await this.readArtifact(request.arguments.taskId, grant);
            const fresh = saved?.tool === "prepare_task" && current.manifestDigest === manifestDigest && saved.artifact.digest === manifestDigest
              ? await readPreparedTask(saved.artifact, grant.id, current.request.arguments.taskId) : null;
            const source = fresh && selectPreparedComplaint(fresh, current.request.arguments, op);
            if (!fresh || !source) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
            const ordered = await this.orderedCommands(fresh, current.request, grant, locked.id);
            const expected = await this.complaintBaseline(fresh, current.request, [...ordered.values()], source);
            if (canonicalJson(before) !== canonicalJson(expected)) throw new TopicFlagWriteRejected("stale", "causal-complaint-baseline-changed");
            // Automatic priority is explained from the global weights. Hold
            // that read dependency through commit against other administrators.
            if (op === "set_complaint_priority_override" && selected.args.priority === null)
              await client.query("select id from forum_complaint_priority_settings where id=1 for share");
            const live = await prepareComplaintCommand(client, grant.userId, this.binding.ownerUserId, op, selected.args);
            if (canonicalJson(expected) !== canonicalJson(live)) throw new TopicFlagWriteRejected("stale", "complaint-command-baseline-changed");
            admitted = true;
          });
          const fields = complaintReceipt(op, applied as unknown as Record<string, unknown>);
          if (!admitted || !fields || !verifyComplaintEffect(op, selected.args, before, fields)) throw new Error("Missing canonical complaint effect");
          const finished = await this.writeReceipt(claimed, "committed", "complaint-command-committed", fields);
          if (!finished) throw new TopicFlagWriteRejected("stale", "delivery-expired");
          return finished;
        }
        if (isAccountWriteTool(request.tool)) {
          if (!manifest) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          const op = request.tool;
          const selected = manifest.targets[request.arguments.targetIndex]?.steps[request.arguments.stepIndex];
          const frozen = selectPreparedAccount(manifest, request.arguments, op);
          if (!selected || !frozen) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          // Compute only from immutable snapshots and earlier receipts. Native
          // admission repeats this under domain/account/session/grant locks.
          const rows = (await this.db.query<TaskCommandRow>("select " + projection + ",result from forum_control_request where task_id=$1 and command_id is not null and replay_of is null", [manifest.taskId])).rows;
          const { args, baseline: before } = await this.accountBaselineBeforeAdmission(manifest, request, rows, frozen);
          let admitted = false;
          const applied = await applyAccountCommand(client, initial.ownerId, this.binding.ownerUserId, op, args,
            initial.commandId!, before, async () => {
              const grant = await this.lockedGrant(initial.grantId, initial.ownerId, initial.sessionId, writeScope);
              const locked = await this.row(initial.id, true);
              if (!this.sameClaim(locked, claimed)) throw new TopicFlagWriteRejected("conflict", "claim-closed");
              if (locked.expired) throw new TopicFlagWriteRejected("stale", "delivery-expired");
              if (locked.code === "write-unconfirmed") throw new TopicFlagWriteRejected("not-committed", "uncertain-attempt-closed");
              const current = await this.writeInput(locked);
              const saved = await this.readArtifact(request.arguments.taskId, grant);
              const fresh = saved?.tool === "prepare_task" && current.manifestDigest === manifestDigest && saved.artifact.digest === manifestDigest
                ? await readPreparedTask(saved.artifact, grant.id, current.request.arguments.taskId) : null;
              if (!fresh) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
              const expected = await this.orderedAccountBaseline(fresh, current.request, grant, locked.id);
              if (!sameBaselineAccount(before, expected.baseline) || canonicalJson(args) !== canonicalJson(expected.args))
                throw new TopicFlagWriteRejected("stale", "causal-account-baseline-changed");
              const live = await prepareAccountCommand(client, grant.userId, this.binding.ownerUserId, op, args, true);
              if (!sameBaselineAccount(expected.baseline, live)) throw new TopicFlagWriteRejected("stale", "account-command-baseline-changed");
              admitted = true;
            });
          const fields = accountReceipt(op, applied as unknown as Record<string, unknown>);
          if (!admitted || !fields || !verifyAccountEffect(op, args, before, fields, initial.commandId!)) throw new Error("Missing canonical account effect");
          const accountPosition = isAuthorizationWrite(op) ? fields.version : op === "set_google_registration" || op === "set_email_registration" || op === "deactivate_account" ? fields.version
            : (await this.db.query<{ position: string }>("select coalesce(max(position),0)::text position from admin_history where action in ('measure.created','measure.changed','measure.lifted','measure.appealResolved') and context->>'targetUserId'=$1", [JSON.parse(before.facts).target.id])).rows[0].position;
          const finished = await this.writeReceipt(claimed, "committed", fields.changed ? "account-command-changed" : "account-command-already-set", { ...fields, accountPosition });
          if (!finished) throw new TopicFlagWriteRejected("stale", "delivery-expired");
          return finished;
        }
        const expected = manifest ? selectPreparedCommand(manifest, request.arguments, request.tool) : null;
        if (!expected || (!isStructurePreparation(expected) && !isMovePreparation(expected) && isSignalPreparation(expected) ? expected.signalKind !== signalKind : signalKind !== undefined) ||
            (isMovePreparation(expected) ? !manifest || moveVisibility !== moveRequiresVisibility(manifest, request.arguments, expected) : moveVisibility !== undefined))
          throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
        const admitCommand = async () => {
            const grant = await this.lockedGrant(initial.grantId, initial.ownerId, initial.sessionId, writeScope);
            const locked = await this.row(initial.id, true);
            if (!this.sameClaim(locked, claimed)) throw new TopicFlagWriteRejected("conflict", "claim-closed");
            if (locked.expired) throw new TopicFlagWriteRejected("stale", "delivery-expired");
            if (locked.code === "write-unconfirmed") throw new TopicFlagWriteRejected("not-committed", "uncertain-attempt-closed");
            if (!await effectivePermission(this.db, grant.userId, topicFlagPermission(request.tool, signalKind), this.binding.ownerUserId))
              throw new ForumControlDenied();
            const current = await this.writeInput(locked);
            const saved = await this.readArtifact(request.arguments.taskId, grant);
            const fresh = saved?.tool === "prepare_task" && current.manifestDigest === manifestDigest &&
                saved.artifact.digest === manifestDigest && current.signalKind === signalKind && current.moveVisibility === moveVisibility
              ? await readPreparedTask(saved.artifact, grant.id, current.request.arguments.taskId) : null;
            const baseline = fresh ? selectPreparedCommand(fresh, current.request.arguments, current.request.tool) : null;
            if (!fresh || !baseline || !sameBaseline(baseline, expected))
              throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
            return this.orderedTopicFlagBaseline(fresh, current.request, grant, locked.id);
        };
        if (isMovePreparation(expected)) {
          if (!manifest || request.tool !== "move_topic") throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          let admitted: TopicMovePreparation | undefined;
          const applied = await applyTopicMove(client, initial.ownerId, expected.topicId, {
            expectedStructureVersion: expected.structureVersion, expectedSectionId: expected.oldSectionId,
            targetSectionId: expected.targetSectionId, expectedLocationVersion: expected.locationVersion,
          }, this.binding.ownerUserId, async () => {
            const baseline = await admitCommand();
            if (!isMovePreparation(baseline)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
            if (moveVisibility && !await effectivePermission(this.db, initial.ownerId, "forum.content.visibility.manage", this.binding.ownerUserId))
              throw new ForumControlDenied();
            admitted = baseline;
            return baseline;
          });
          const fields = { target: {kind:"topic" as const,id:applied.topicId}, changed:applied.changed, version:applied.locationVersion,
            structureVersion:applied.structureVersion, oldSectionId:applied.oldSectionId, currentSectionId:applied.currentSectionId,
            oldCategoryId:applied.oldCategoryId, targetCategoryId:applied.targetCategoryId, visibilityVersion:applied.visibilityVersion,
            isHidden:applied.isHidden, ...(applied.historyEventId ? {eventId:applied.historyEventId} : {}) };
          const receipt = moveReceipt(fields);
          if (!admitted || !receipt || !verifyMoveReceipt(admitted,receipt)) throw new Error("Missing canonical Move effect");
          const finished = await this.writeReceipt(claimed,"committed",applied.changed?"topic-move-changed":"topic-move-already-set",fields);
          if (!finished) throw new TopicFlagWriteRejected("stale","delivery-expired");
          return finished;
        }
        if (isStructurePreparation(expected)) {
          if (!manifest || !isStructureOperation(request.tool)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          const selected = manifest.targets[request.arguments.targetIndex].steps[request.arguments.stepIndex];
          let admitted: StructurePreparation | undefined;
          const applied = await applyPreparedStructure(client, initial.ownerId, request.tool, selected.args, expected,
            this.binding.ownerUserId, async () => {
              const baseline = await admitCommand();
              if (!isStructurePreparation(baseline)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
              admitted = baseline;
              return baseline;
            });
          const fields = {
            target: { kind: request.tool.endsWith("category") ? "category" as const : "section" as const, id: applied.value.id },
            changed: applied.changed, version: applied.structureVersion, sortPosition: applied.value.sortPosition,
            parentCategoryId: "categoryId" in applied.value ? applied.value.categoryId : null,
            neighborId: applied.neighborId, neighborPosition: applied.neighborPosition,
            ...(applied.historyEventId ? { eventId: applied.historyEventId } : {}),
          };
          const receipt = structureReceipt(request.tool, fields);
          if (!admitted || !receipt || !verifyStructureReceipt(request.tool, admitted, receipt)) throw new Error("Missing canonical structure effect");
          const finished = await this.writeReceipt(claimed, "committed", applied.changed ? "structure-changed" : "structure-already-set", fields);
          if (!finished) throw new TopicFlagWriteRejected("stale", "delivery-expired");
          return finished;
        }
        const prepared = { expected, admit: async () => {
          const baseline = await admitCommand();
          if (isStructurePreparation(baseline) || isMovePreparation(baseline)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          return baseline;
        } };
        const pin = isPinWriteTool(request.tool);
        const tx = drizzle(client);
        const actor = { topicId: expected.topicId, actorId: initial.ownerId };
        const measure = withOwnerUserMeasureAdmission(this.binding.ownerUserId);
        const solution = isSolutionWriteTool(request.tool);
        const locale = isLocaleWriteTool(request.tool);
        const visibility = isVisibilityWriteTool(request.tool);
        const moderation = request.tool === "set_help_solution_moderation";
        const duplicate = isDuplicateWriteTool(request.tool);
        const signalReview = request.tool === "resolve_help_signal";
        let signalOutcome: HelpSignalReviewResult | undefined;
        let duplicateOutcome: HelpDuplicateResult | undefined;
        let outcome: { changed: boolean; version?: string; revisionId?: string; historyEventId: string | null; supersededSignalIds?: string[] };
        if (signalReview) {
          if (!isSignalPreparation(expected) || !manifest || signalKind !== expected.signalKind) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          const selected = manifest.targets[request.arguments.targetIndex].steps[request.arguments.stepIndex];
          signalOutcome = await applyHelpSignalReview(tx, expected.signalId, actor.actorId, selected.args.resolution as HelpSignalResolution, measure,
            { topicId: actor.topicId, kind: expected.signalKind, admit: async () => {
              const baseline = await prepared.admit();
              if (!isSignalPreparation(baseline)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
              return baseline;
            } });
          outcome = signalOutcome;
        } else if (duplicate) {
          if (!isDuplicatePreparation(expected) || !manifest) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          const selected = manifest.targets[request.arguments.targetIndex].steps[request.arguments.stepIndex];
          const preparedDuplicate = { admit: async () => {
            const baseline = await prepared.admit();
            if (!isDuplicatePreparation(baseline)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
            return baseline;
          } };
          duplicateOutcome = request.tool === "confirm_help_duplicate"
            ? await applyHelpDuplicateConfirmation(tx, actor.topicId, expected.originalTopicId, actor.actorId, measure, preparedDuplicate)
            : request.tool === "remove_help_duplicate"
              ? await applyHelpDuplicateRemoval(tx, actor.topicId, actor.actorId, expected.relationshipId!, measure, preparedDuplicate)
              : await applyHelpDuplicateAppealResolution(tx, actor.topicId, actor.actorId, selected.args.resolution as HelpDuplicateAppealResolution,
                  expected.pendingAppealId!, measure, preparedDuplicate);
          outcome = duplicateOutcome;
        } else if (moderation) {
          if (!isModerationPreparation(expected) || !manifest) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          const selected = manifest.targets[request.arguments.targetIndex].steps[request.arguments.stepIndex];
          const status = selected.args.status as HelpSolutionModerationStatus | null;
          outcome = await applyHelpSolutionModeration(tx, actor.topicId, status,
            normalizeHelpModerationReason(status, selected.args.outdatedReason as string | null), actor.actorId,
            expected.answerPostId, measure, { admit: async () => {
              const baseline = await prepared.admit();
              if (!isModerationPreparation(baseline)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
              return baseline;
            } });
        } else if (visibility) {
          if (!isVisibilityPreparation(expected) || !manifest) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          const selected = manifest.targets[request.arguments.targetIndex].steps[request.arguments.stepIndex];
          const input = { ...actor, hidden: request.tool.startsWith("hide"), expectedVisibilityVersion: expected.targetVisibilityVersion,
            expectedRevisionId: expected.targetRevisionId, reason: String(selected.args.reason),
            ...(expected.postId === null ? {} : { postId: expected.postId }) };
          const reason = validateVisibilityCommand(input);
          if (!reason) throw new TopicFlagWriteRejected("conflict", "invalid-visibility-reason");
          const result = await applyContentVisibility(tx, { ...input, reason, postId: expected.postId }, measure,
            this.binding.ownerUserId, { admit: async () => {
              const baseline = await prepared.admit();
              if (!isVisibilityPreparation(baseline)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
              return baseline;
            } });
          outcome = { ...result, version: String(result.visibilityVersion) };
        } else if (locale) {
          if (!isLocalePreparation(expected) || !manifest) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          const selected = manifest.targets[request.arguments.targetIndex].steps[request.arguments.stepIndex];
          outcome = await applySourceLocaleCorrection(tx, { ...actor, postId: expected.postId,
            sourceLocale: normalizeCorrectedSourceLocale(String(selected.args.sourceLocale)) }, measure, { admit: async () => {
              const baseline = await prepared.admit();
              if (!isLocalePreparation(baseline)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
              return baseline;
            } });
        } else if (solution) {
          if (!isSolutionPreparation(expected)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
          const preparedSolution = { expected, admit: async () => {
            const baseline = await prepared.admit();
            if (!isSolutionPreparation(baseline)) throw new TopicFlagWriteRejected("stale", "prepared-step-unavailable");
            return baseline;
          } };
          outcome = request.tool === "set_topic_solved"
            ? await applyTopicSolved(tx, actor.topicId, actor.actorId, "any", measure, preparedSolution)
            : await applyBestAnswer(tx, actor.topicId, expected.candidatePostId!, actor.actorId, "any", measure, preparedSolution);
        } else if (pin) {
          outcome = await applyTopicPin(tx, { ...actor, isPinned: request.tool === "pin_topic" }, measure, prepared);
        } else {
          const closure = await applyTopicClosure(tx, { ...actor, isClosed: request.tool === "close_topic",
            expectedClosureVersion: expected.closureVersion }, measure, prepared);
          outcome = { ...closure, version: String(closure.closureVersion) };
        }
        const version = outcome.version;
        if (locale ? !outcome.revisionId : version === undefined) throw new Error("Missing canonical write version");
        if (signalOutcome && !signalReceiptEffect({ ...signalOutcome, eventId: signalOutcome.historyEventId }))
          throw new Error("Missing canonical signal effect");
        if (duplicateOutcome && !duplicateReceiptEffect(request.tool, { ...duplicateOutcome, eventId: duplicateOutcome.historyEventId }))
          throw new Error("Missing canonical duplicate effect");
        if (solution && (!readSupersededIds(outcome.supersededSignalIds) ||
            (!outcome.changed && outcome.supersededSignalIds!.length > 0)))
          throw new Error("Missing canonical solution effect");
        if (moderation && (!readSupersededIds(outcome.supersededSignalIds) ||
            outcome.changed !== (outcome.historyEventId !== null || outcome.supersededSignalIds!.length > 0)))
          throw new Error("Missing canonical moderation effect");
        const code = (signalReview ? "help-signal-" : duplicate ? "help-duplicate-" : moderation ? "help-moderation-" : visibility ? "visibility-" : locale ? "source-locale-" : solution ? "topic-solution-" : pin ? "topic-pin-" : "topic-closure-") +
          (outcome.changed ? "changed" : "already-set");
        const finished = await this.writeReceipt(claimed, "committed", code, {
          target: { kind: topicWriteTargetKind(request.tool),
            id: signalReview && isSignalPreparation(expected) ? expected.signalId : request.tool === "resolve_help_duplicate_appeal" && isDuplicatePreparation(expected) ? expected.pendingAppealId! :
              (isLocalePreparation(expected) || isVisibilityPreparation(expected)) ? expected.postId ?? expected.topicId : expected.topicId },
          changed: outcome.changed, ...(locale ? { revisionId: outcome.revisionId } : { version }),
          ...(outcome.historyEventId ? { eventId: outcome.historyEventId } : {}),
          ...((moderation || solution) ? { supersededSignalIds: outcome.supersededSignalIds } : {}),
          ...(signalOutcome ? { signalKind: signalOutcome.signalKind, signalOutcome: signalOutcome.signalOutcome,
            signalEffect: signalOutcome.signalEffect, relationshipId: signalOutcome.relationshipId,
            supersededSignalIds: signalOutcome.supersededSignalIds } : {}),
          ...(duplicateOutcome ? { relationshipId: duplicateOutcome.relationshipId, appealId: duplicateOutcome.appealId,
            appealOutcome: duplicateOutcome.appealOutcome, supersededSignalIds: duplicateOutcome.supersededSignalIds } : {}),
        });
        if (!finished) throw new TopicFlagWriteRejected("stale", "delivery-expired");
        return finished;
      });
    } catch (error) {
      // AuthLifecycleTransaction guarantees rollback before returning a
      // normal domain/query error. An uncertain BEGIN/COMMIT/ROLLBACK makes
      // the connection unusable; never manufacture a negative receipt then.
      if (!this.lifecycle.connectionUsable) throw error;
      const failure = writeFailure(error, claimed.tool);
      return this.transaction(async () => {
        // This tx only records proven no-effect evidence. It never admits
        // a revoked grant, takes a domain lock or publishes a receipt.
        const locked = await this.row(claimed.id, true);
        if (!this.sameClaim(locked, claimed)) return null;
        return this.writeReceipt(claimed, failure.status === "skipped" ? "not-committed" : failure.status, failure.code);
      });
    }
  }

  /** Called under the caller's live delegation lock by read-only planning.
   * A private artifact cannot be used before its matching GitHub receipt. */
  async readArtifact(id: string, grant: ForumControlGrant): Promise<{ tool: string; artifact: Record<string, unknown> } | null> {
    if (!isTransportUuid(id)) return null;
    const result = await this.db.query<{ tool: string; artifact: unknown }>(
      "select tool,artifact from forum_control_request where artifact_id=$1 and grant_id=$2 and owner_id=$3 and session_id=$4 " +
      "and outcome='read-ok' and receipt_comment_id is not null and artifact_expires_at>clock_timestamp()",
      [id, grant.id, grant.userId, grant.sessionId]);
    const row = result.rows[0];
    return row && isRecord(row.artifact) ? { tool: row.tool, artifact: row.artifact } : null;
  }

  private async clearExpiredReadResult(row: OverviewRequestRow): Promise<void> {
    if (row.expired && !row.commandId)
      await this.db.query("update forum_control_request set result=null where id=$1 and result is not null", [row.id]);
  }

  /** A status lookup is deliberately unable to invoke a reader or dispatcher. */
  inspect(id: string, grant: ForumControlGrant, allowReboundWrite = false, scope: ForumControlScope = readScope): Promise<OverviewRequestRow | null> {
    return this.withStatusRequest(id, grant, async row => {
      await this.clearExpiredReadResult(row);
      if (row.commandId && row.receiptExpired) return null;
      return row;
    }, allowReboundWrite, scope);
  }

  /** Only the response path can distinguish a retained, expired receipt
   * window from a missing request, and only with the original live grant. */
  inspectForReply(id: string, grant: ForumControlGrant, allowReboundWrite = false,
    scope: ForumControlScope = readScope): Promise<RequestReplyLookup | null> {
    return this.withStatusRequest<RequestReplyLookup | null>(id, grant, async (row, current) => {
      if (row.commandId && row.receiptExpired) {
        if (!sameGrant(row, current) || !row.taskId || !row.finishedAt || !isTopicFlagWriteTool(row.tool)) return null;
        if (row.tool !== "resolve_help_signal" &&
            !await effectivePermission(this.db, current.userId, topicFlagPermission(row.tool), this.binding.ownerUserId))
          throw new ForumControlDenied();
        return { kind: "receipt-expired", identity: { id: row.id, taskId: row.taskId, commandId: row.commandId, tool: row.tool } };
      }
      await this.clearExpiredReadResult(row);
      return { kind: "request", row };
    }, allowReboundWrite, scope);
  }

  /** Record uncertainty only for the original durable attempt. A later
   * committed receipt wins over this marker; it is never a terminal outcome. */
  async noteUncertain(claimed: OverviewRequestRow): Promise<void> {
    await this.transaction(async () => {
      const row = await this.row(claimed.id, true);
      if (!this.sameClaim(row, claimed)) return;
      await this.db.query("update forum_control_request set outcome_code='write-unconfirmed' where id=$1 and finished_at is null", [row.id]);
    });
  }

  /** After expiry, holding the same account/grant/request locks used by
   * completeTopicFlag proves no earlier transaction can still commit without
   * observing the closed attempt. No domain mutation or new claim. If the
   * lock cannot be acquired, the caller must keep the outcome unknown. */
  reconcileExpiredWrite(id: string, grant: ForumControlGrant, scope: ForumControlScope = readScope): Promise<OverviewRequestRow | null> {
    return this.withStatusRequest(id, grant, async row => {
      if (!row.commandId || row.receiptExpired || !row.expired || row.finishedAt || !row.startedAt || row.attempt !== 1) return row;
      return this.writeReceipt(row, "not-committed", "expired-attempt-closed");
    }, true, scope);
  }

  /** Snapshot of existing progress only. A retained receipt can outlive its
   * private preparation, but never grants access to missing old steps. */
  async inspectTaskProgress(taskId: string, expected: ForumControlGrant,
    displaySteps: ReadonlySet<string> = new Set()): Promise<TaskProgress | null> {
    if (!isTransportUuid(taskId)) return null;
    return this.transaction(async () => {
      const grant = await this.lockedGrant(expected.id, expected.userId, expected.sessionId);
      const rows = (await this.db.query<OverviewRequestRow>(
        "select " + projection + " from forum_control_request where task_id=$1 and command_id is not null and replay_of is null " +
        "order by target_index,step_index limit 101", [taskId])).rows;
      if (!rows.length) return null; // Stage C undispatched preparation path
      if (rows.length > 100) throw new TopicFlagWriteRejected("conflict", "task-manifest-changed");
      const first = rows[0], mode = first.taskMode;
      if (mode !== "single" && mode !== "compound" && mode !== "bulk")
        throw new TopicFlagWriteRejected("conflict", "task-manifest-changed");
      if (first.ownerId !== grant.userId) throw new ForumControlDenied();
      const same = sameGrant(first, grant);
      if (!same) {
        const old = await loadForumControlGrant(this.db, first.grantId);
        if (!old || old.userId !== first.ownerId || old.sessionId !== first.sessionId ||
            old.clientId !== grant.clientId || old.issuer !== grant.issuer || old.resource !== grant.resource ||
            old.repositoryId !== grant.repositoryId) throw new ForumControlDenied();
      }
      const byStep = new Map<string, OverviewRequestRow>();
      const checkedPermissions = new Set<string>();
      for (const row of rows) {
        if (row.grantId !== first.grantId || row.ownerId !== first.ownerId || row.sessionId !== first.sessionId ||
            row.taskMode !== mode || row.manifestDigest !== first.manifestDigest || row.targetIndex === null ||
            row.stepIndex === null || !Number.isInteger(row.targetIndex) || row.targetIndex < 0 || row.targetIndex >= 100 ||
            !Number.isInteger(row.stepIndex) || row.stepIndex < 0 || row.stepIndex >= 100 || !isTopicFlagWriteTool(row.tool))
          throw new TopicFlagWriteRejected("conflict", "task-manifest-changed");
        if (row.tool === "move_topic") await this.admitCommandStatus(row, grant);
        const permission = topicFlagPermission(row.tool, await this.storedSignalKind(row));
        if (!checkedPermissions.has(permission)) {
          if (!await effectivePermission(this.db, grant.userId, permission, this.binding.ownerUserId))
            throw new ForumControlDenied();
          checkedPermissions.add(permission);
        }
        byStep.set(row.targetIndex + ":" + row.stepIndex, row);
      }
      const artifact = same ? await this.readArtifact(taskId, grant) : null;
      if (artifact) {
        const manifest = artifact.tool === "prepare_task" ? await readPreparedTask(artifact.artifact, grant.id, taskId) : null;
        if (!manifest || manifest.mode !== mode ||
            (manifest.digest !== first.manifestDigest && !(mode === "single" && first.manifestDigest === null)) ||
            rows.some(row => manifest.targets[row.targetIndex!]?.steps[row.stepIndex!]?.op !== row.tool))
          throw new TopicFlagWriteRejected("conflict", "task-manifest-changed");
        const steps: TaskProgressStep[] = [];
        for (const target of manifest.targets) {
          let stopped = false;
          for (const [stepIndex, step] of target.steps.entries()) {
            const coordinate = target.targetIndex + ":" + stepIndex;
            const row = byStep.get(coordinate);
            const plannedTarget = displaySteps.has(coordinate) ? await this.preparedDisplayTarget(manifest,
              { taskId, targetIndex: target.targetIndex, stepIndex }, grant) : undefined;
            steps.push({ targetIndex: target.targetIndex, stepIndex, op: step.op,
              ...(row ? { row } : {}), skipped: !row && stopped, ...(plannedTarget ? { plannedTarget } : {}) });
            if (taskStepState(row) === "stopped") stopped = true;
          }
        }
        return { taskId, mode, digest: manifest.digest, coverage: "manifest", steps };
      }
      const steps: TaskProgressStep[] = rows.flatMap(row =>
        row.receiptExpired || (!same && !row.finishedAt) || !isTopicFlagWriteTool(row.tool) ? [] :
          [{ targetIndex: row.targetIndex!, stepIndex: row.stepIndex!, op: row.tool, row, skipped: false }]);
      if (!steps.length) throw new ForumControlDenied();
      return { taskId, mode, digest: first.manifestDigest, coverage: "receipts-only", steps };
    });
  }

  /** Only a server-confirmed App receipt comment can be recorded. The caller
   * verifies the exact envelope through the GitHub adapter, outside the tx. */
  recordReceiptPublication(id: string, grant: ForumControlGrant, receiptRef: string,
    commentId: string, previousCommentId: string | null = null, scope: ForumControlScope = readScope): Promise<OverviewRequestRow | null> {
    if (!validCommentId(commentId)) return Promise.resolve(null);
    return this.withStatusRequest(id, grant, async row => {
      if ((row.commandId ? row.receiptExpired : row.expired) || !row.finishedAt || row.receiptRef !== receiptRef) return null;
      // Two publishers can race after GitHub accepted the same opaque ref.
      // Preserve the first recorded comment unless the caller has verified
      // that exact previous comment is missing/mismatched.
      if (row.receiptCommentId !== previousCommentId) return row;
      const result = await this.db.query<OverviewRequestRow>(
        "update forum_control_request set receipt_comment_id=$2 where id=$1 and finished_at is not null " +
        "and receipt_comment_id is not distinct from $3 returning " + projection,
        [row.id, commentId, previousCommentId]);
      return result.rows[0] ?? null;
    }, true, scope);
  }

  /** The protected payload is not returned by inspect/register/claim. The
   * caller must have freshly verified this exact receipt through the App API. */
  readPublished(id: string, grant: ForumControlGrant, receiptRef: string, commentId: string,
    admitProjection: (grant: ForumControlGrant, tool: string, args: Record<string, unknown>, result: Record<string, unknown>) => Promise<boolean> = async () => false): Promise<OverviewOutcome | null> {
    return this.withRequest(id, grant, async (row, currentGrant) => {
      if (row.commandId || row.expired || !row.finishedAt || row.receiptRef !== receiptRef || row.receiptCommentId !== commentId) return null;
      if (row.outcome === "denied" || row.outcome === "unavailable" || row.outcome === "stale" || row.outcome === "conflict")
        return { status: row.outcome, ...(row.code ? { code: row.code } : {}) };
      if (row.outcome !== "read-ok") return null;
      const result = await this.db.query<{ result: unknown; input: unknown }>(
        "select result,input from forum_control_request where id=$1 and expires_at>clock_timestamp()", [id]);
      const input = result.rows[0]?.input ?? {};
      const payload = result.rows[0]?.result;
      if (!isRecord(input) || !isRecord(payload) || !await admitProjection(currentGrant, row.tool, input, payload)) return null;
      return isRecord(payload) ? { status: "read-ok", result: payload, ...(row.code ? { code: row.code } : {}) } : null;
    });
  }

  /** Minimal committed/negative receipt only, with fresh read delegation,
   * matching verified GitHub envelope, and current native permission. */
  readPublishedWrite(id: string, grant: ForumControlGrant, receiptRef: string,
    commentId: string, scope: ForumControlScope = readScope): Promise<Record<string, unknown> | null> {
    return this.withStatusRequest(id, grant, async (row, current) => {
      if (!row.commandId || !row.taskId || row.targetIndex === null || row.stepIndex === null ||
          row.receiptExpired || !row.finishedAt || row.receiptRef !== receiptRef ||
          row.receiptCommentId !== commentId || !isTopicFlagWriteTool(row.tool) ||
          (row.tool !== "resolve_help_signal" &&
            !await effectivePermission(this.db, current.userId, topicFlagPermission(row.tool), this.binding.ownerUserId))) return null;
      const payload = (await this.db.query<{ result: unknown }>("select result from forum_control_request where id=$1", [row.id])).rows[0]?.result;
      if (!row.outcome || row.outcome === "read-ok" || !row.code || !isRecord(payload) ||
          payload.requestId !== row.id || payload.commandId !== row.commandId || payload.taskId !== row.taskId ||
          payload.op !== row.tool || payload.status !== row.outcome || payload.code !== row.code) return null;
      const receipt = { requestId: row.id, taskId: row.taskId, commandId: row.commandId,
        op: row.tool, status: row.outcome, code: row.code };
      if (row.outcome !== "committed") {
        const attemptedTarget = readAttemptedTarget(row.tool, payload.attemptedTarget);
        return attemptedTarget ? { ...receipt, attemptedTarget } : null;
      }
      if (isComplaintWriteTool(row.tool)) {
        const effect = complaintReceipt(row.tool, payload);
        return effect ? { ...receipt, ...effect } : null;
      }
      if (isAccountWriteTool(row.tool)) {
        const effect = accountReceipt(row.tool, payload);
        return effect ? { ...receipt, ...effect } : null;
      }
      if (row.tool === "move_topic") {
        const effect = moveReceipt(payload);
        return effect ? { ...receipt, ...effect } : null;
      }
      if (isStructureOperation(row.tool)) {
        const effect = structureReceipt(row.tool, payload);
        return effect ? { ...receipt, ...effect } : null;
      }
      if (["sortPosition", "parentCategoryId", "neighborId", "neighborPosition", "structureVersion", "oldSectionId", "currentSectionId",
        "oldCategoryId", "targetCategoryId", "visibilityVersion", "isHidden", "moveVisibility"].some(key => Object.hasOwn(payload, key))) return null;
      if (!exactKeys(payload.target, ["kind", "id"]) || payload.target.kind !== topicWriteTargetKind(row.tool) ||
          typeof payload.target.id !== "string" || !payload.target.id || typeof payload.changed !== "boolean" ||
          (Object.hasOwn(payload, "eventId") && (!payload.changed || !isTransportUuid(payload.eventId)))) return null;
      if (row.tool === "resolve_help_signal") {
        const effect = signalReceiptEffect(payload);
        if (!effect || (effect.signalOutcome === "superseded" ? !effect.supersededSignalIds.includes(payload.target.id) : effect.supersededSignalIds.includes(payload.target.id))) return null;
        return { ...receipt, target: { kind: "help-signal", id: payload.target.id }, ...effect };
      }
      if (Object.hasOwn(payload, "signalKind") || Object.hasOwn(payload, "signalOutcome") || Object.hasOwn(payload, "signalEffect")) return null;
      if (isDuplicateWriteTool(row.tool)) {
        const effect = duplicateReceiptEffect(row.tool, payload);
        if (!effect || (row.tool === "resolve_help_duplicate_appeal" && payload.target.id !== effect.appealId)) return null;
        return { ...receipt, target: { kind: payload.target.kind, id: payload.target.id }, ...effect };
      }
      if (Object.hasOwn(payload, "relationshipId") || Object.hasOwn(payload, "appealId") || Object.hasOwn(payload, "appealOutcome")) return null;
      if (row.tool === "set_help_solution_moderation") {
        const ids = readSupersededIds(payload.supersededSignalIds);
        if (!ids || Object.hasOwn(payload, "revisionId") || typeof payload.version !== "string" ||
            !/^(0|[1-9][0-9]{0,18})$/.test(payload.version) || String(BigInt(payload.version)) !== payload.version ||
            BigInt(payload.version) > 9223372036854775807n ||
            payload.changed !== (Object.hasOwn(payload, "eventId") || ids.length > 0)) return null;
        return { ...receipt, target: { kind: "topic", id: payload.target.id }, changed: payload.changed,
          version: payload.version, supersededSignalIds: ids, ...(payload.eventId ? { eventId: payload.eventId } : {}) };
      }
      if (isSolutionWriteTool(row.tool)) {
        const ids = readSupersededIds(payload.supersededSignalIds);
        if (!ids || Object.hasOwn(payload, "revisionId") || typeof payload.version !== "string" ||
            !/^(0|[1-9][0-9]{0,9})$/.test(payload.version) || Number(payload.version) > 2147483647 ||
            (payload.changed ? !isTransportUuid(payload.eventId) : ids.length > 0 || row.tool === "set_topic_solved"))
          return null;
        return { ...receipt, target: { kind: "topic", id: payload.target.id }, changed: payload.changed,
          version: payload.version, supersededSignalIds: ids, ...(payload.changed ? { eventId: payload.eventId } : {}) };
      }
      if (Object.hasOwn(payload, "supersededSignalIds") || (payload.changed && !isTransportUuid(payload.eventId))) return null;
      if (isLocaleWriteTool(row.tool)) {
        if (Object.hasOwn(payload, "version") || typeof payload.revisionId !== "string" || !payload.revisionId ||
            (payload.changed && !isTransportUuid(payload.revisionId))) return null;
        return { ...receipt, target: { kind: payload.target.kind, id: payload.target.id }, changed: payload.changed,
          revisionId: payload.revisionId, ...(payload.changed ? { eventId: payload.eventId } : {}) };
      }
      if (Object.hasOwn(payload, "revisionId")) return null;
      if (payload.version !== undefined && (typeof payload.version !== "string" ||
          !/^(0|[1-9][0-9]{0,18})$/.test(payload.version) || String(BigInt(payload.version)) !== payload.version ||
          BigInt(payload.version) > 9223372036854775807n)) return null;
      if (!isPinWriteTool(row.tool) && (typeof payload.version !== "string" || BigInt(payload.version) > 2147483647n)) return null;
      return { ...receipt, target: { kind: payload.target.kind, id: payload.target.id }, changed: payload.changed,
        ...(payload.version !== undefined ? { version: payload.version } : {}),
        ...(payload.changed ? { eventId: payload.eventId } : {}) };
    }, true, scope);
  }

}
