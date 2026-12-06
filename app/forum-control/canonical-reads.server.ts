import { ForumInspectionArgumentError } from "./forum-inspection-arguments.server";
import { createComplaintPreparation } from "../../db/hyperdrive-complaint-command";
import { ComplaintCommandStale } from "../../db/complaint-command";
import { AccountCommandConflict, AccountCommandStale } from "../../db/account-command";
import { AccountStateUnavailableError } from "../../db/account-state";
import { AuthorizationUnavailableError, InvalidAuthorizationInputError } from "../../db/authorization-service";
import { OwnerAccountLifecycleValidationError } from "../../db/owner-account-lifecycle";
import { RegistrationSettingsConflictError, RegistrationSettingsValidationError } from "../../db/registration-settings";
import { createAccountPreparation } from "../../db/hyperdrive-account-command";
import { requireAdminActorAccess } from "../admin/access.server";
import { parseHistoryCursor } from "../admin/history.server";
import { hiddenQueueQuery } from "../admin/visibility-queue-path";
import { parseOwnerHistoryQuery } from "../super-admin/history-query.server";
import { COMPLAINT_MAX_PAGE_INDEX, complaintId, ComplaintForbiddenError, ComplaintInputError, ComplaintNotFoundError } from "../../db/complaints-domain";
import type { PermissionKey } from "../authorization/catalog";
import { isBoundOwner } from "../authorization/owner";
import type { IntegrationRuntimeFacts } from "../observability/integration-runtime";
import { createHyperdriveAdminForum, AdminForumUnavailableError } from "../../db/hyperdrive-admin-forum";
import { createHyperdriveAdminUsers, AdminUsersUnavailableError } from "../../db/hyperdrive-admin-users";
import { createHyperdriveAdminHistory, AdminHistoryUnavailableError } from "../../db/hyperdrive-admin-history";
import type { AdminHistoryEvent } from "../../db/admin-history";
import { createHyperdriveForumReader, createHyperdriveHelpDuplicateReader, createHyperdriveHelpSignalReader, ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import type { TopicPostsReadCursor } from "../../db/forum-repository";
import { createHyperdriveForumStructureReader, createHyperdriveStructurePreparation, StructureReadUnavailableError } from "../../db/hyperdrive-forum-structure-reader";
import { createHyperdriveHiddenQueue } from "../../db/hyperdrive-private-visibility-queue";
import { createHyperdriveForumAttachmentStore, ForumAttachmentStorageUnavailableError } from "../../db/hyperdrive-forum-attachments";
import { createHyperdriveUserMeasures, UserMeasuresUnavailableError } from "../../db/hyperdrive-user-measures";
import { createHyperdriveAuthorization } from "../../db/hyperdrive-authorization";
import { createHyperdriveOwnerProfile, OwnerProfileUnavailableError } from "../../db/hyperdrive-owner-profile";
import { OwnerAccountLifecycleUnavailableError } from "../../db/hyperdrive-owner-account-lifecycle";
import type { OwnerSourceCoverage } from "../../db/owner-native-history";
import type { ComplaintQueueCase } from "../complaints/queue-contract";
import { withComplaintSourceDirections } from "../complaints/queue-directions";
import { InMemoryLocaleRegistry } from "../localization/registry";
import { sha256Text } from "../localization/fingerprint";
import { createHyperdriveRegistryLoader } from "../../db/hyperdrive-registry";
import { createHyperdriveComplaintQueue } from "../../db/hyperdrive-complaint-queue";
import { createHyperdriveComplaintReview } from "../../db/hyperdrive-complaint-review";
import { createHyperdriveComplaintAppeal } from "../../db/hyperdrive-complaint-appeal";
import { ComplaintStorageUnavailableError, isComplaintStorageUnavailable } from "../../db/hyperdrive-complaints";
import { createHyperdriveRegistrationSettings, RegistrationSettingsUnavailableError } from "../../db/hyperdrive-registration-settings";
import { createHyperdriveOwnerSystem, OwnerSystemUnavailableError } from "../../db/hyperdrive-owner-system";
import type { OwnerIntegrationsCurrent } from "../../db/owner-integration-catalog";
import { createHyperdriveOwnerOverview } from "../../db/hyperdrive-owner-overview";
import { createHyperdriveOwnerLocalization } from "../../db/hyperdrive-owner-localization";
import type { OwnerLocalizationCurrent } from "../../db/owner-localization-monitoring";
import type { RetainedStorageSample } from "../../db/owner-file-monitoring";
import { createHyperdriveOwnerFiles } from "../../db/hyperdrive-owner-files";
import { createHyperdriveOwnerData } from "../../db/hyperdrive-owner-data";
import { createHyperdriveOwnerIntegrations } from "../../db/hyperdrive-owner-integrations";
import { withForumAdministrativeRestrictions } from "../../db/user-measure-admin-forum";
import { StructureForbiddenError, StructureValidationError, StructureNotFoundError, StructureConflictError } from "../../db/forum-structure";
import { HiddenQueueForbiddenError, HiddenQueueUnavailableError } from "../../db/private-visibility-queue";
import { UserMeasureForbiddenError } from "../../db/user-measure-authority";
import { InvalidUserMeasureInputError, UserMeasureConflictError, UserMeasureNotFoundError } from "../../db/user-measures";
import { AuthorizationNotFoundError, AuthorizationForbiddenError, AuthorizationRoleSlugConflictError } from "../../db/authorization-repository";
import type { ForumControlGrant } from "./delegation-admission.server";
import { InvalidReadCursorError, scopedReadCursor } from "./read-cursor.server";
import { canonicalJson, exactKeys, isRecord } from "./transport-wire.server";
import { boundedTextPrefix, jsonByteLength, projectMonitorData, projectMonitorLocalization, projectRead, ProjectionTooLargeError, readProjections, type LocalizationDetailPosition } from "./read-projections";
import { readResultByteLimit } from "./read-result-limits";
import { isValidReadToolInput, type ReadToolName } from "./read-tool-contract";
import type { OverviewOutcome } from "./request-store.server";

type Args = Record<string, unknown>;
type ReadName = Exclude<ReadToolName, "read_admin_overview">;
type Scope = "web" | "combined" | "placeholder";

/** The private profile's top-level observedAt is its snapshot clock, not
 * an account revision. Session expiry, lifecycle and History are still
 * compared exactly, including every nested timestamp. */
export function sameReadProjection(name: ReadToolName, stored: unknown, fresh: unknown): boolean {
  if (!isRecord(stored) || !isRecord(fresh)) return false;
  if (name !== "read_owner_user_private_profile") return canonicalJson(stored) === canonicalJson(fresh);
  if (typeof stored.observedAt !== "string" || typeof fresh.observedAt !== "string") return false;
  const comparable = (projection: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(projection).filter(([key]) => key !== "observedAt"));
  return canonicalJson(comparable(stored)) === canonicalJson(comparable(fresh));
}
// These are retained aggregate/operational observations, not projections of
// an individual mutable resource. Their clocks/counters intentionally change
// during receipt delivery; fresh grant admission still applies to every read.
// Every other reader, including new registry entries, is revalidated.
const observationReaders = new Set<ReadToolName>([
  "read_super_admin_overview", "read_monitor_system", "read_monitor_accounts",
  "read_monitor_security", "read_monitor_forum", "read_monitor_localization",
  "read_monitor_notifications", "read_monitor_files", "read_monitor_administration",
  "read_monitor_moderation", "read_monitor_background", "read_monitor_data",
  "read_monitor_integrations", "read_monitor_infrastructure",
]);
export function requiresReadProjectionRevalidation(name: ReadToolName): boolean {
  return !observationReaders.has(name);
}
export function sameReadResult(name: ReadToolName, stored: Record<string, unknown>, fresh: Record<string, unknown>): boolean {
  return stored.source === fresh.source && stored.coverage === fresh.coverage &&
    stored.nextCursor === fresh.nextCursor && sameReadProjection(name, stored.projection, fresh.projection);
}

export class ReadRejected extends Error {
  constructor(readonly status: "denied" | "stale" | "conflict", readonly code: string) { super(code); }
}
const denied = () => new ReadRejected("denied", "resource-unavailable");
const invalidCursor = () => new ReadRejected("conflict", "invalid-cursor-or-filter");
const missing = <T>(result: T | null | undefined): T => {
  if (result == null) throw denied();
  return result;
};

export type ReadFailure = Exclude<OverviewOutcome, { status: "read-ok" }>;

/** Revalidation returns only a failure or null (current). Never substitute a
 * fresh payload for the immutable published observation. */
export async function revalidateReadResult(name: ReadToolName, stored: Record<string, unknown>,
  readFresh: () => Promise<OverviewOutcome>): Promise<ReadFailure | null> {
  try {
    const fresh = await readFresh();
    if (fresh.status !== "read-ok") return fresh;
    // Overview's native reader can report a partial result when a source
    // fails. A newly absent previously observed source is not evidence of
    // changed data.
    if (name === "read_admin_overview" && isRecord(stored.projection) && isRecord(fresh.result.projection) &&
        ["counts", "recent"].some(key => {
          const old = stored.projection as Record<string, unknown>;
          const current = fresh.result.projection as Record<string, unknown>;
          return old[key] != null && current[key] == null;
        })) return { status: "unavailable", code: "canonical-reader-unavailable" };
    return sameReadResult(name, stored, fresh.result) ? null : { status: "stale", code: "projection-changed" };
  } catch (error) { return classifyReadFailure(error); }
}

export function classifyReadFailure(error: unknown): ReadFailure {
  if (error instanceof ForumInspectionArgumentError) return { status: "conflict", code: error.code };
  if (error instanceof ProjectionTooLargeError) return { status: "conflict", code: "projection-too-large" };
  if (error instanceof AuthorizationRoleSlugConflictError) return { status: "conflict", code: "role-slug-in-use" };
  if (error instanceof ComplaintCommandStale) return { status: "stale", code: "complaint-command-baseline-changed" };
  if (error instanceof AccountCommandStale) return { status: "stale", code: "account-command-baseline-changed" };
  if (error instanceof AccountCommandConflict || error instanceof InvalidAuthorizationInputError ||
      error instanceof OwnerAccountLifecycleValidationError || error instanceof RegistrationSettingsConflictError || error instanceof RegistrationSettingsValidationError)
    return { status: "conflict", code: "invalid-account-command" };
  if (error instanceof ReadRejected) return { status: error.status, code: error.code };
  if (error instanceof StructureConflictError) return { status: error.reason === "stale" || error.reason === "parent-changed" ? "stale" : "conflict", code: "structure-" + error.reason };
  if (error instanceof InvalidReadCursorError) return { status: "conflict", code: "invalid-cursor-or-filter" };
  if (error instanceof StructureValidationError || error instanceof ComplaintInputError || error instanceof InvalidUserMeasureInputError || error instanceof UserMeasureConflictError)
    return { status: "conflict", code: "invalid-filter-or-input" };
  if (error instanceof HiddenQueueForbiddenError || error instanceof StructureForbiddenError || error instanceof StructureNotFoundError ||
      error instanceof ComplaintForbiddenError || error instanceof ComplaintNotFoundError ||
      error instanceof UserMeasureForbiddenError || error instanceof UserMeasureNotFoundError || error instanceof AuthorizationNotFoundError || error instanceof AuthorizationForbiddenError ||
      (error instanceof Response && [401, 403, 404].includes(error.status))) return { status: "denied", code: "resource-unavailable" };
  if (error instanceof Response && error.status === 400) return { status: "conflict", code: "invalid-filter-or-input" };
  if (error instanceof AccountStateUnavailableError || error instanceof AuthorizationUnavailableError ||
      error instanceof AdminForumUnavailableError || error instanceof AdminHistoryUnavailableError || error instanceof AdminUsersUnavailableError ||
      error instanceof ForumStorageUnavailableError || error instanceof ForumAttachmentStorageUnavailableError ||
      error instanceof HiddenQueueUnavailableError || error instanceof StructureReadUnavailableError ||
      error instanceof ComplaintStorageUnavailableError || error instanceof UserMeasuresUnavailableError ||
      error instanceof RegistrationSettingsUnavailableError || error instanceof OwnerAccountLifecycleUnavailableError ||
      error instanceof OwnerProfileUnavailableError || error instanceof OwnerSystemUnavailableError ||
      (error instanceof Response && error.status === 503) || isComplaintStorageUnavailable(error)) {
    return { status: "unavailable", code: "canonical-reader-unavailable" };
  }
  return { status: "unavailable", code: "unexpected-read-failure" };
}

interface Page {
  value: unknown;
  next?: string | number | Record<string, unknown> | null;
  source?: Scope;
  partial?: boolean;
  unavailable?: boolean;
  observedAt?: string;
  revisionText?: { kind: "list"; originalLengths: readonly number[] } | { kind: "chunk" };
}
const resultPage = (value: unknown, next?: Page["next"]): Page => ({ value, next });

type RevisionItem = { id: string; originalContent: string; sourceLocale: string; createdAt: Date | string };
function revisionListing(items: readonly RevisionItem[], next: Page["next"]): Page {
  return {
    ...resultPage({ items: items.map(item => ({ ...item, originalContentOffset: 0, originalContentHasMore: false })) }, next),
    revisionText: { kind: "list", originalLengths: items.map(item => item.originalContent.length) },
  };
}

function revisionOffset(position: unknown): number {
  if (position === undefined) return 0;
  if (!exactKeys(position, ["revisionTextOffset"]) || typeof position.revisionTextOffset !== "number" ||
      !Number.isSafeInteger(position.revisionTextOffset) || position.revisionTextOffset <= 0) throw invalidCursor();
  return position.revisionTextOffset;
}

function revisionChunk(items: readonly RevisionItem[], revisionId: string, offset: number): Page {
  const item = missing(items.find(candidate => candidate.id === revisionId));
  if (offset > 0 && offset >= item.originalContent.length) throw invalidCursor();
  // 4096 UTF-16 units stay below the text budget even with six-byte JSON escapes.
  const originalContent = boundedTextPrefix(item.originalContent.slice(offset), 4096);
  const nextOffset = offset + originalContent.length;
  const originalContentHasMore = nextOffset < item.originalContent.length;
  return { ...resultPage({ items: [{ ...item, originalContent, originalContentOffset: offset, originalContentHasMore }] },
    originalContentHasMore ? { revisionTextOffset: nextOffset } : null),
  revisionText: { kind: "chunk" }, partial: originalContentHasMore };
}

/** Native coverage metadata is present even when the proven gap is zero. */
export function hasKnownHistoryGap(coverage: readonly OwnerSourceCoverage[] | undefined): boolean {
  return coverage?.some(item => BigInt(item.count) > 0n) ?? false;
}
const ATTENTION_MAX_PAGE_INDEX = 10000;
const MEASURES_MAX_PAGE_INDEX = 1000;
const numberPage = (value: unknown, max = ATTENTION_MAX_PAGE_INDEX): number => {
  if (value === undefined || value === null) return 0;
  if (!Number.isSafeInteger(value) || Number(value) < 0 || Number(value) > max) throw invalidCursor();
  return Number(value);
};
/** Preserve native zero-based page metadata without advertising a continuation
 * outside the reader's own accepted range. */
function attentionPage<T extends { page: number; hasMore: boolean }>(native: T): Page {
  const pageLimitReached = native.page === ATTENTION_MAX_PAGE_INDEX && native.hasMore;
  const hasMore = native.hasMore && !pageLimitReached;
  return { value: { ...native, hasMore, pageLimitReached },
    next: hasMore ? native.page + 1 : null, partial: pageLimitReached };
}
function pendingMeasuresPage<T extends { nextPage: number | null }>(native: T): Page {
  const pageLimitReached = native.nextPage !== null && native.nextPage > MEASURES_MAX_PAGE_INDEX;
  const nextPage = pageLimitReached ? null : native.nextPage;
  return { value: { ...native, nextPage, pageLimitReached }, next: nextPage, partial: pageLimitReached };
}
/** Complaints expose one-based pages, independent of the native zero-based
 * service. An omitted page is the first page; never coerce arbitrary input. */
function complaintPageIndex(value: unknown): number {
  if (value === undefined) return 0;
  if (typeof value !== "number" || !Number.isSafeInteger(value) ||
      value < 1 || value > COMPLAINT_MAX_PAGE_INDEX + 1) throw invalidCursor();
  return value - 1;
}
function publishComplaintPage<T extends { page: number; hasMore: boolean }>(native: T) {
  const pageLimitReached = native.page === COMPLAINT_MAX_PAGE_INDEX && native.hasMore;
  return { ...native, page: native.page + 1, hasMore: native.hasMore && !pageLimitReached, pageLimitReached };
}
function complaintPage<T extends { page: number; hasMore: boolean }>(native: T): Page {
  const value = publishComplaintPage(native);
  return { value, partial: value.pageLimitReached };
}
function publishComplaintReview(native: import("../../app/complaints/review-contract").ReviewCase) {
  const reports = publishComplaintPage(native.reports), notes = publishComplaintPage(native.notes);
  const evidence = publishComplaintPage(native.evidence), context = publishComplaintPage(native.context);
  return { value: { ...native, reports, notes, evidence, context },
    partial: [reports, notes, evidence, context].some(page => page.pageLimitReached) };
}
function textCursor(value: unknown): string | undefined {
  if (value === undefined || typeof value === "string") return value;
  throw invalidCursor();
}
function keyed(value: unknown, timestamp: string) {
  if (value === undefined) return undefined;
  if (!isRecord(value) || typeof value.id !== "string" || typeof value[timestamp] !== "string") throw invalidCursor();
  return { id: value.id, timestamp: String(value[timestamp]) };
}
function readPageKey(value: unknown, field: "createdAt" | "activityAt") {
  const key = keyed(value, field);
  if (key) {
    const millis = key.timestamp.slice(0, -4) + "Z";
    const parsed = new Date(millis);
    if (!key.id || key.id.includes("\0") || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(key.timestamp) ||
        !Number.isFinite(parsed.getTime()) || parsed.toISOString() !== millis) throw invalidCursor();
  }
  return key;
}
function createdAtCursor(value: unknown) {
  if (value !== undefined && !exactKeys(value, ["id", "createdAt"])) throw invalidCursor();
  const key = readPageKey(value, "createdAt");
  return key && { id: key.id, createdAt: key.timestamp };
}
function topicPostsCursor(value: unknown): TopicPostsReadCursor | undefined {
  if (value === undefined) return undefined;
  if (exactKeys(value, ["id", "createdAt"])) return createdAtCursor(value);
  if (!exactKeys(value, ["id", "createdAt", "attachmentAfter", "revisionId", "visibilityVersion"]) ||
      !exactKeys(value.attachmentAfter, ["id", "createdAt"]) ||
      typeof value.revisionId !== "string" || !value.revisionId ||
      typeof value.visibilityVersion !== "number" || !Number.isSafeInteger(value.visibilityVersion) ||
      value.visibilityVersion < 0) throw invalidCursor();
  const post = createdAtCursor({ id: value.id, createdAt: value.createdAt });
  const attachmentAfter = createdAtCursor(value.attachmentAfter);
  if (!post || !attachmentAfter) throw invalidCursor();
  return { ...post, attachmentAfter, revisionId: value.revisionId, visibilityVersion: value.visibilityVersion };
}
function searchCursor(value: unknown) {
  const key = readPageKey(value, "activityAt");
  if (!key) return undefined;
  if (!exactKeys(value, ["id", "activityAt", "rank"]) || (value.rank !== 1 && value.rank !== 2 && value.rank !== 3)) throw invalidCursor();
  return { id: key.id, activityAt: key.timestamp, rank: value.rank };
}
function adminHistoryReason(event: AdminHistoryEvent): string | null {
  // Only these native producers own a reason. Do not copy a stray retained
  // reason column from an unrelated event or an internal context field.
  switch (event.change.action) {
    case "topic.hidden": case "topic.restored": case "post.hidden": case "post.restored":
    case "measure.created": case "measure.changed": case "measure.lifted": case "measure.appealResolved":
      return event.reason ?? null;
    case "help.solutionModerationChanged":
      return event.change.context.after === "outdated" ? event.reason ?? null : null;
    default: return null;
  }
}
function localizationDetailCursor(position: unknown): (LocalizationDetailPosition & { identityDigest: string }) | undefined {
  if (position === undefined) return undefined;
  if (!exactKeys(position, ["localeOffset", "bundleOffset", "identityDigest"]) ||
      typeof position.identityDigest !== "string" || !/^[0-9a-f]{64}$/.test(position.identityDigest) ||
      typeof position.localeOffset !== "number" || !Number.isSafeInteger(position.localeOffset) || position.localeOffset < 0 ||
      typeof position.bundleOffset !== "number" || !Number.isSafeInteger(position.bundleOffset) || position.bundleOffset < 0 ||
      (position.localeOffset === 0 && position.bundleOffset === 0)) throw invalidCursor();
  return { localeOffset: position.localeOffset, bundleOffset: position.bundleOffset, identityDigest: position.identityDigest };
}
function localizationIdentityDigest(current: OwnerLocalizationCurrent) {
  // Guard the offset against insertion, removal or reordering. Values and
  // measurement clocks are intentionally not carried into another request.
  return sha256Text(canonicalJson(["localization-detail-identities-v1",
    current.locales.map(({ tag }) => tag), current.bundles.map(({ locale, namespace }) => [locale, namespace]),
  ]));
}
function flattenMonitors(area: string, value: unknown, qualifiers: readonly { path: string; value: boolean }[] = []): Page {
  const measures: Array<{ path: string; value: string | number | boolean | null }> = [];
  let partial = false;
  // Reserve recording qualifiers from the fixed current native DTO shapes.
  // Otherwise a large earlier monitor (e.g. Data application checks) can
  // consume the entire scalar budget before a later recording failure.
  const reserved = new Set<string>();
  function reserve(path: string, node: string | boolean) {
    if (measures.length >= 200) { partial = true; return; }
    measures.push({ path, value: node });
    reserved.add(path);
  }
  function reserveRecording(node: unknown, path: string, withKey = false) {
    if (!isRecord(node) || (node.recording !== "available" && node.recording !== "unavailable")) return;
    if (node.recording === "unavailable") partial = true;
    reserve(path + ".recording", node.recording);
    if (withKey && typeof node.key === "string") reserve(path + ".key", node.key);
  }
  reserveRecording(value, area);
  if (isRecord(value)) {
    if (Array.isArray(value.monitors))
      value.monitors.forEach((monitor, index) => reserveRecording(monitor, area + ".monitors." + index, true));
    reserveRecording(value.database, area + ".database");
    if (area === "background") reserveRecording(value.attachmentCleanup, area + ".attachmentCleanup", true);
  }
  for (const qualifier of qualifiers) reserve(qualifier.path, qualifier.value);
  // Input comes only from server-owned, already bounded Super-admin DTOs.
  function visit(node: unknown, path: string, depth: number) {
    if (reserved.has(path)) return;
    if (depth > 8 || measures.length >= 200) { partial = true; return; }
    if (typeof node === "string" || typeof node === "number" || typeof node === "boolean" || node === null) {
      if ((["quality", "status"].some(key => path.endsWith("." + key)) &&
          ["unavailable", "partial", "incompatible", "limited", "degraded"].includes(String(node))) ||
          (path.endsWith(".recording") && node === "unavailable")) partial = true;
      measures.push({ path, value: node });
    } else if (Array.isArray(node)) {
      node.forEach((item, index) => visit(item, path + "." + index, depth + 1));
    } else if (isRecord(node)) {
      for (const [key, entry] of Object.entries(node)) {
        if (!/^[A-Za-z0-9_.-]{1,100}$/.test(key) || /token|secret|passwordHash|objectKey|payload|url|recent/i.test(key)) continue;
        visit(entry, path + "." + key, depth + 1);
      }
    }
  }
  visit(value, area, 0);
  return { value: { area, measures }, partial };
}

function flattenStorageMonitor<T extends { storageSamples: RetainedStorageSample[] }>(
  area: "files" | "integrations", value: T, qualifiers: readonly { path: string; value: boolean }[] = [],
): Page {
  const { storageSamples, ...facts } = value;
  const page = flattenMonitors(area, facts, qualifiers);
  if (!isRecord(page.value)) throw new ProjectionTooLargeError();
  return { ...page, value: { ...page.value,
    storageSamples: Object.fromEntries(storageSamples.map(({ scope, sample }) => [scope, sample])),
  } };
}

function flattenIntegrations(value: OwnerIntegrationsCurrent): Page {
  const qualifiers: Array<{ path: string; value: boolean }> = [];
  // Native fact slots carry a typed schema check, not the stored payload.
  for (const slot of ["verificationMail", "passwordResetMail", "passwordCreateMail", "emailChangeOldMail", "emailChangeNewMail"] as const) {
    const recognized = value.authentication[slot]?.values.payloadSchemaRecognized;
    if (typeof recognized === "boolean")
      qualifiers.push({ path: "integrations.authentication." + slot + ".values.payloadSchemaRecognized", value: recognized });
  }
  for (const slot of ["taskOutcome", "providerExecution"] as const) {
    const recognized = value.translation[slot]?.values.payloadSchemaRecognized;
    if (typeof recognized === "boolean")
      qualifiers.push({ path: "integrations.translation." + slot + ".values.payloadSchemaRecognized", value: recognized });
  }
  const page = flattenStorageMonitor("integrations", value, qualifiers);
  return { ...page, partial: page.partial || qualifiers.some(qualifier => !qualifier.value) };
}

export interface ControlReadConfig {
  connectionString: string;
  cursorSecret: string;
  ownerUserId: string;
  localizationConnectionString?: string;
  mode?: string;
  integrationFacts?: IntegrationRuntimeFacts;
}

export function createCanonicalReads(config: ControlReadConfig) {
  const { connectionString: db, ownerUserId: owner } = config;
  const rawAuthorization = createHyperdriveAuthorization(db, undefined, owner);
  const authorization = withForumAdministrativeRestrictions(rawAuthorization, db, undefined, owner);
  const forum = createHyperdriveForumReader(db);
  const helpDuplicate = createHyperdriveHelpDuplicateReader(db, authorization);
  const helpSignal = createHyperdriveHelpSignalReader(db, authorization);
  const admin = createHyperdriveAdminForum(db);
  const adminHistory = createHyperdriveAdminHistory(db);
  const structure = createHyperdriveForumStructureReader(db, authorization, owner);
  const structurePreparation = createHyperdriveStructurePreparation(db, authorization);
  const hidden = createHyperdriveHiddenQueue(db, authorization);
  const users = createHyperdriveAdminUsers(db);
  const measures = createHyperdriveUserMeasures(db, owner);
  const profile = createHyperdriveOwnerProfile(db);
  const queue = createHyperdriveComplaintQueue(db, authorization, undefined, owner);
  const loadComplaintRegistry = config.localizationConnectionString
    ? createHyperdriveRegistryLoader(config.localizationConnectionString) : undefined;
  const review = createHyperdriveComplaintReview(db, authorization, undefined, owner);
  const appeal = createHyperdriveComplaintAppeal(db, authorization, undefined, owner);
  const system = createHyperdriveOwnerSystem(db, config.mode ?? "local", owner);
  const registrations = createHyperdriveRegistrationSettings(db, owner);
  const requirePermission = async (actor: string, key: PermissionKey) => {
    if (!await authorization.forUser(actor).has(key)) throw denied();
  };
  const requireForum = async (actor: string) => {
    if (!(await requireAdminActorAccess(authorization, actor)).canReadForum) throw denied();
  };

  type PageSize = { posts?: number; attachments?: number; history?: number };
  const reads: Record<ReadName, (actor: string, args: Args, position: unknown, grant: ForumControlGrant, size: PageSize) => Promise<Page>> = {
    list_categories: async (actor, args, position) => {
      await requireForum(actor);
      const page = await admin.listCategories({search: String(args.search ?? "").trim(), after: textCursor(position)});
      return resultPage(page, page.next);
    },
    read_category: async (actor, args, position) => {
      await requireForum(actor);
      const page = missing(await admin.readCategory(String(args.categoryId), {search: String(args.search ?? "").trim(), after: textCursor(position)}));
      return resultPage(page, page.sections.next);
    },
    read_section: async (actor, args) => {
      await requireForum(actor);
      return resultPage(missing(await admin.readSection(String(args.sectionId))));
    },
    list_section_topics: async (actor, args, position) => {
      await requireForum(actor);
      const page = missing(await admin.readSectionTopics(String(args.sectionId), {search: String(args.search ?? "").trim(), after: textCursor(position)}));
      return resultPage(page, page.topics.next);
    },
    search_topics: async (actor, args, position) => {
      await requireForum(actor);
      const search = String(args.search).normalize("NFKC").trim().replace(/\s+/gu, " ");
      // Match the native search limit after normalization; a RangeError
      // elsewhere can be a reader invariant, not user input.
      if (search.length > 200) throw new ReadRejected("conflict", "invalid-filter-or-input");
      const page = await forum.searchTopicsPage(search, searchCursor(position));
      return resultPage({ items: page.items }, page.next && { ...page.next });
    },
    list_structure_destinations: async (actor, args, position) => {
      const kind = args.kind === "categories" ? "categories" : "sections";
      if (kind === "categories" && args.parent !== undefined) throw invalidCursor();
      const page = await structure.listDestinations(actor, { kind, search: String(args.search ?? "").trim(),
        parent: args.parent === undefined ? undefined : String(args.parent), after: textCursor(position) });
      return resultPage(page, page.next);
    },
    read_topic_move_context: async (actor, args) => resultPage(missing(await structure.readMoveContext(actor, String(args.topicId)))),
    read_topic: async (actor, args, position, _grant, size) => {
      await requireForum(actor);
      const { topic, next } = missing(await forum.readTopicPostsPage(String(args.topicId), topicPostsCursor(position), size.posts, size.attachments));
      const move = await structure.readMoveContext(actor, topic.id);
      return resultPage({ ...topic, locationVersion: move?.locationVersion, structureVersion: move?.structureVersion }, next && { ...next });
    },
    read_post_revisions: async (actor, args, position) => {
      await requireForum(actor);
      await requirePermission(actor, "forum.post.history.read");
      const postId = String(args.postId);
      const topicId = String(args.topicId);
      if (args.revisionId !== undefined) {
        const revisionId = String(args.revisionId);
        const offset = revisionOffset(position);
        const page = await forum.readPostHistoryPage(postId, topicId, undefined, revisionId);
        return revisionChunk(page.items, revisionId, offset);
      }
      const page = await forum.readPostHistoryPage(postId, topicId, createdAtCursor(position));
      if (!page.items.length && (position === undefined || (await forum.readPostLocation(postId))?.topicId !== topicId)) throw denied();
      return revisionListing(page.items, page.next && { ...page.next });
    },
    list_hidden_topics: (actor, _args, pos) => hiddenList(actor, "topic", pos),
    list_hidden_posts: (actor, _args, pos) => hiddenList(actor, "post", pos),
    inspect_hidden_topic: async (actor, args) => resultPage(missing(await hidden.inspect(actor, {kind: "topic", topicId: String(args.topicId)}))),
    inspect_hidden_post: async (actor, args) => resultPage(missing(await hidden.inspect(actor, {kind: "post", topicId: String(args.topicId), postId: String(args.postId)}))),
    read_hidden_post_revisions: async (actor, args, position) => {
      await requirePermission(actor, "forum.post.history.read");
      const target = { kind: "post", topicId: String(args.topicId), postId: String(args.postId) } as const;
      if (!await hidden.inspect(actor, target)) throw denied();
      if (args.revisionId !== undefined) {
        const revisionId = String(args.revisionId);
        const offset = revisionOffset(position);
        const page = await hidden.revisions(actor, target, undefined, revisionId);
        return revisionChunk(page.items, revisionId, offset);
      }
      const value = await hidden.revisions(actor, target, createdAtCursor(position));
      return revisionListing(value.items, value.next ? { ...value.next } : null);
    },
    read_hidden_attachment: async (actor, args) => {
      const item = missing(await hidden.attachment(actor, String(args.topicId), String(args.postId), String(args.attachmentId)));
      return resultPage({ ...item, path: "/en/admin/forum/topics/" + encodeURIComponent(String(args.topicId)) + "/posts/" +
        encodeURIComponent(String(args.postId)) + "/attachments/" + encodeURIComponent(String(args.attachmentId)) });
    },
    read_attention_signals: async (actor, args, position) => {
      const resolver = authorization.forUser(actor);
      const [needs, solution, duplicate] = await Promise.all([resolver.has("forum.helpNeedsDetails.manage"),
        resolver.has("forum.solution.manageAny"), resolver.has("forum.helpDuplicate.manage")]);
      if (!needs && !solution && !duplicate) throw denied();
      const group = (args.group ?? "mixed") as import("../../db/forum-repository").ForumAttentionQueueGroup;
      const page = await forum.readHelpAttentionCases(group, { signalKinds: [
        ...(needs ? ["needs-details" as const] : []),
        ...(solution ? ["needs-review" as const, "solution-outdated" as const] : []),
        ...(duplicate ? ["duplicate" as const] : [])], appeals: duplicate }, numberPage(position), "signals");
      return attentionPage({ ...page, cases: page.cases.map(item => ({
        ...item, topicUnavailable: item.topicUnavailable === true,
      })) });
    },
    read_attention_security: async (actor, _args, position) => {
      await requirePermission(actor, "forum.attachmentSecurity.read");
      const page = await createHyperdriveForumAttachmentStore(db).readSecurityAttachmentEvents(numberPage(position));
      return attentionPage(page);
    },
    list_users: async (actor, args, position) => {
      await requirePermission(actor, "admin.users.read");
      const page = await users.listUsers({search: String(args.search ?? "").trim(), after: textCursor(position)});
      return resultPage(page, page.next);
    },
    read_user_profile: async (_actor, args) => resultPage(missing(await forum.readProfile(String(args.userId)))),
    read_user_authorization: async (actor, args) => {
      await requirePermission(actor, "access.authorization.manage");
      const userId = String(args.userId);
      const state = await authorization.resolveUser(userId);
      return resultPage({ userId, role: state.role, explicitAssignment: state.explicitAssignment,
        grants: state.grants, effectivePermissions: state.effectivePermissions,
        ...(isBoundOwner(userId, owner) && state.authoritySource === "owner" ? { authoritySource: state.authoritySource } : {}),
        overrides: Object.entries(state.overrides).map(([permission, effect]) => ({ permission, effect })) });
    },
    read_user_measures: async (actor, args, position) => {
      const { target, next } = await measures.adminTargetMeasuresPage(actor, String(args.userId), createdAtCursor(position));
      return resultPage(target, next && { ...next });
    },
    list_measures: async (actor, _args, position) => {
      const page = await measures.adminPendingAppeals(actor, numberPage(position, MEASURES_MAX_PAGE_INDEX));
      return pendingMeasuresPage(page);
    },
    read_measure: async (actor, args) => {
      const { detail, partial } = await measures.adminDetailExcerpt(actor, String(args.measureId));
      // A native bounded excerpt, not a keyset page.
      return { ...resultPage(detail), partial };
    },
    read_role: async (actor, args) => {
      await requirePermission(actor, "access.authorization.manage");
      return resultPage(missing(await authorization.readRole(String(args.roleId))));
    },
    read_owner_user_private_profile: async (actor, args, position, grant) => {
      const target = String(args.userId);
      const sessionCursor = isRecord(position) ? position.sessions : position;
      const historyCursor = isRecord(position) ? position.history : undefined;
      const account = missing(await profile.readTarget({ targetId: target, viewerUserId: actor,
        currentSessionId: grant.sessionId, before: sessionCursor === null ? undefined : textCursor(sessionCursor) }));
      // Even on a sessions-only continuation, keep the current native History
      // coverage fact. Do not re-emit already consumed History entries.
      const history = historyCursor === null
        ? { entries: [], next: null, coverage: await profile.readCoverage(target) }
        : await profile.readHistory(target, textCursor(historyCursor));
      const sessions = sessionCursor === null ? null : account.nextSessionsCursor;
      return { ...resultPage({ ...account, sessions: sessionCursor === null ? [] : account.sessions, history },
        sessions || history.next ? { sessions, history: history.next } : null), partial: hasKnownHistoryGap(history.coverage) };
    },
    list_complaint_cases: async (actor, args) => {
      const native = await queue.readQueue(actor, complaintPageIndex(args.page));
      return presentComplaintPage(native.cases, cases => complaintPage({ ...native, cases }));
    },
    read_complaint_triage: async (actor, args) => {
      const native = await queue.readTriage(actor, complaintId(args.caseId));
      return presentComplaintPage([native], cases => resultPage(cases[0]));
    },
    read_complaint_review: async (actor, args) => publishComplaintReview(await review.read(actor, complaintId(args.caseId), reviewPages(args))),
    read_complaint_context: async (actor, args) => resultPage(await review.context(actor, complaintId(args.caseId), complaintId(args.postId))),
    read_complaint_evidence: async (actor, args) => {
      const [id, asset] = [complaintId(args.caseId), complaintId(args.attachmentId)];
      const { fileName, byteSize } = await review.evidence(actor, id, asset);
      return resultPage({ id: asset, fileName, byteSize, path: "/en/attention/complaints/" + encodeURIComponent(id) + "/evidence/" + encodeURIComponent(asset) });
    },
    list_resolved_complaints: async (actor, args) => complaintPage(await queue.readResolvedHistory(actor, complaintPageIndex(args.page))),
    read_complaint_history: async (actor, args) => complaintPage(await queue.readHistoryTimeline(actor, complaintId(args.caseId), complaintPageIndex(args.page))),
    list_pending_complaint_appeals: async (actor, args) => complaintPage(await appeal.pendingQueue(actor, complaintPageIndex(args.page))),
    read_complaint_appeal: async (actor, args) => {
      const native = await appeal.review(actor, complaintId(args.caseId), complaintId(args.appealId), reviewPages(args));
      const review = publishComplaintReview(native.caseReview);
      return { value: { ...native, caseReview: review.value }, partial: review.partial };
    },
    read_complaint_appeal_context: async (actor, args) => resultPage(await appeal.context(actor, complaintId(args.caseId), complaintId(args.appealId), complaintId(args.postId))),
    read_complaint_appeal_evidence: async (actor, args) => {
      const [id, aid, asset] = [complaintId(args.caseId), complaintId(args.appealId), complaintId(args.attachmentId)];
      const { fileName, byteSize } = await appeal.evidence(actor, id, aid, asset);
      return resultPage({ id: asset, fileName, byteSize, path: "/en/attention/complaints/" + encodeURIComponent(id) +
        "/appeals/" + encodeURIComponent(aid) + "/evidence/" + encodeURIComponent(asset) });
    },
    read_complaint_priority_settings: async actor => resultPage(await queue.readPrioritySettings(actor)),
    read_admin_history: async (actor, _args, position, _grant, size) => {
      await requirePermission(actor, "admin.history.read");
      const query = new URL("https://internal.invalid/");
      if (position !== undefined) query.searchParams.set("before", textCursor(position)!);
      const { events, next } = await adminHistory.read(parseHistoryCursor(query.href), size.history);
      return resultPage({ events: events.map(event => ({ eventId: event.id, at: event.at, actorId: event.actorId, actorLabel: event.actorLabel,
        action: event.change.action, targetType: event.change.targetType, targetId: event.change.targetId, targetLabel: event.change.targetLabel,
        context: event.change.context, reason: adminHistoryReason(event) })) }, next?.position);
    },
    read_super_admin_overview: async () => {
      if (!config.localizationConnectionString || !config.integrationFacts) return { value: {}, unavailable: true };
      const value = await createHyperdriveOwnerOverview(db, config.localizationConnectionString, owner, config.mode ?? "local", config.integrationFacts, () => null).readCurrent();
      const monitors = flattenMonitors("overview", {
        figures: value.areas.map(area => ({ area: area.area, figures: area.figures.slice(0, 3) })),
        recording: value.recording, terminalCoverage: value.terminalCoverage,
      });
      const summary = monitors.value as Record<string, unknown>;
      // Explicit native coverage facts, not recent History content or sample
      // rows. Keep them outside the generic sensitive-key/measure filter.
      return { ...monitors, value: { ...summary,
        recentUnavailable: value.recentUnavailable, sampleCoverageUnavailable: value.sampleCoverageUnavailable,
        areas: value.areas.map(({area, status, sources}) => ({ area, status, sources })) },
        source: "combined", partial: monitors.partial || value.recentUnavailable || value.sampleCoverageUnavailable ||
          value.areas.some(area => area.figures.length > 3 || area.status === "partial" || area.status === "unavailable") };
    },
    read_monitor_system: async () => flattenMonitors("system", await system.readSystem()),
    read_monitor_accounts: async () => {
      const value = await system.readSa02Current();
      return flattenMonitors("accounts", { ...value, monitors: value.monitors.filter(item => item.key.startsWith("accounts.")) });
    },
    read_monitor_security: async () => {
      const value = await system.readSa02Current();
      return flattenMonitors("security", { ...value, monitors: value.monitors.filter(item => item.key.startsWith("security.")) });
    },
    read_monitor_forum: async () => flattenMonitors("forum", await system.readNativeCurrent("forum")),
    read_monitor_localization: async (_actor, _args, position) => {
      const start = localizationDetailCursor(position);
      if (!config.localizationConnectionString) return { value: {}, unavailable: true };
      const current = await createHyperdriveOwnerLocalization(db, config.localizationConnectionString, owner).readCurrent();
      let identityDigest: string | undefined;
      if (start) {
        identityDigest = await localizationIdentityDigest(current);
        if (identityDigest !== start.identityDigest) throw new ReadRejected("stale", "localization-detail-identities-changed");
        if (start.localeOffset > current.locales.length || start.bundleOffset > current.bundles.length ||
            (start.localeOffset === current.locales.length && start.bundleOffset === current.bundles.length)) throw invalidCursor();
      }
      const { nextDetail, ...page } = projectMonitorLocalization(current, start);
      return { ...page, next: nextDetail ? { ...nextDetail, identityDigest: identityDigest ?? await localizationIdentityDigest(current) } : null };
    },
    read_monitor_notifications: async () => flattenMonitors("notifications", await system.readNativeCurrent("notifications")),
    read_monitor_files: async () => config.integrationFacts ?
      flattenStorageMonitor("files", await createHyperdriveOwnerFiles(db, config.integrationFacts.bucketBound, owner).readCurrent()) :
      { value: {}, unavailable: true },
    read_monitor_administration: async () => flattenMonitors("administration", await system.readNativeCurrent("administration")),
    read_monitor_moderation: async () => flattenMonitors("moderation", await system.readNativeCurrent("moderation")),
    read_monitor_background: async () => {
      const translation = await system.readTaskCurrent();
      const nativeTranslationPartial = translation.values.failureGroupsTruncated === true || translation.values.reasonGroupsTruncated === true;
      const cleanupUnavailable = () => ({ ...flattenMonitors("background", { ...translation,
        attachmentCleanup: { key: "background.attachments", status: "unavailable" },
      }), partial: true });
      if (!config.integrationFacts) return cleanupUnavailable();
      try {
        const attachmentCleanup = await createHyperdriveOwnerFiles(db, config.integrationFacts.bucketBound, owner).readCleanup();
        const page = flattenMonitors("background", { ...translation, attachmentCleanup });
        return { ...page, partial: page.partial || nativeTranslationPartial };
      } catch (error) {
        if (error instanceof OwnerSystemUnavailableError) return cleanupUnavailable();
        throw error;
      }
    },
    read_monitor_data: async () => config.localizationConnectionString ?
      projectMonitorData(await createHyperdriveOwnerData(db, config.localizationConnectionString, owner).readCurrent()) :
      { value: {}, unavailable: true },
    read_monitor_integrations: async () => config.integrationFacts ?
      flattenIntegrations(await createHyperdriveOwnerIntegrations(db, owner, () => system.readSystem(), config.integrationFacts, () => null).readCurrent()) :
      { value: {}, unavailable: true },
    read_monitor_infrastructure: async () => ({ value: { area: "infrastructure", state: "placeholder", measures: [] }, source: "placeholder", partial: true }),
    read_owner_history: async (_actor, args, position) => {
      if (args.area === undefined && args.monitor === undefined) throw invalidCursor();
      return ownerHistory(args, position);
    },
    read_owner_event_log: async (_actor, args, position) => ownerHistory(args, position),
    read_registration_settings: async () => resultPage(await registrations.read()),
    read_authorization_settings: async (actor, _args, position) => {
      await requirePermission(actor, "access.authorization.manage");
      if (position !== undefined && (!exactKeys(position, ["isSystem", "slug"]) ||
          typeof position.isSystem !== "boolean" || typeof position.slug !== "string" ||
          !/^[a-z][a-z0-9-]{0,62}$/.test(position.slug))) throw invalidCursor();
      const after = position === undefined ? undefined : position as { isSystem: boolean; slug: string };
      const page = await rawAuthorization.listRoleDetailsPage(after);
      return resultPage({ roles: page.roles }, page.next && { ...page.next });
    },
  };

  async function presentComplaintPage(cases: ComplaintQueueCase[], page: (items: ComplaintQueueCase[]) => Page): Promise<Page> {
    if (!cases.length) return page(cases);
    if (!loadComplaintRegistry) {
      return { ...page(withComplaintSourceDirections(cases, new InMemoryLocaleRegistry())), source: "web", partial: true };
    }
    const loaded = await loadComplaintRegistry();
    const result = page(withComplaintSourceDirections(cases, loaded.registry));
    return { ...result, source: "combined", partial: result.partial || loaded.health.status === "degraded" };
  }

  async function hiddenList(actor: string, kind: "topic" | "post", position: unknown): Promise<Page> {
    const params = new URLSearchParams({ kind });
    if (position !== undefined && !exactKeys(position, ["id", "changedAt"])) throw invalidCursor();
    const before = keyed(position, "changedAt");
    if (before) { params.set("beforeChangedAt", before.timestamp); params.set("beforeId", before.id); }
    const page = await hidden.list(actor, hiddenQueueQuery(params));
    return resultPage(page, page.next ? { ...page.next } : null);
  }
  async function ownerHistory(args: Args, position: unknown): Promise<Page> {
    const url = new URL("https://internal.invalid/");
    for (const key of ["area", "monitor", "origin", "kind", "from", "until"])
      if (args[key] !== undefined) url.searchParams.set(key, String(args[key]));
    if (position !== undefined) url.searchParams.set("before", textCursor(position)!);
    let filters;
    try { filters = parseOwnerHistoryQuery(url.href, { limit: 5 }); }
    catch { throw invalidCursor(); }
    // Native observations can carry several kilobytes of semantic values.
    // Keep the page bounded without dropping fields or advancing past rows.
    const page = await system.readSa02History(filters);
    return { ...resultPage(page, page.next), partial: hasKnownHistoryGap(page.coverage) };
  }
  function reviewPages(args: Args) {
    const index = (key: string) => complaintPageIndex(args[key]);
    return { reports: index("reports"), notes: index("notes"), evidence: index("evidence"), context: index("context") };
  }
  return {
    complaintPreparation: createComplaintPreparation(db, owner),
    accountPreparation: createAccountPreparation(db, owner),
    authorization, forum, helpDuplicate, helpSignal, admin, adminHistory, structure, structurePreparation, hidden, users, measures, profile, queue, review, appeal, registrations,
    async read(name: ReadName, args: Args, grant: ForumControlGrant): Promise<OverviewOutcome> {
      try {
        if (!isBoundOwner(grant.userId, owner)) throw denied();
        if (!isValidReadToolInput(name, args)) throw new ReadRejected("conflict", "invalid-filter-or-input");
        const cursor = await scopedReadCursor(config.cursorSecret, [name, grant.id, Object.fromEntries(
          Object.entries(args).filter(([key]) => key !== "cursor"))]);
        const position = await cursor.decode(args.cursor);
        // On structural overflow shrink the native post page first, then the
        // attachment page if one post still cannot fit. Every retry starts
        // from the SAME original key; the native continuation covers only
        // the emitted rows.
        const sizes: PageSize[] = name === "read_topic"
          ? [...[15, 7, 3, 1].map(posts => ({ posts, attachments: 200 })),
            ...[50, 10, 1].map(attachments => ({ posts: 1, attachments }))]
          : name === "read_admin_history" ? [25, 10, 4, 1].map(history => ({ history })) : [{}];
        for (const [index, size] of sizes.entries()) {
          const page = await reads[name](grant.userId, args, position, grant, size);
          if (page.unavailable) return { status: "unavailable", code: "canonical-reader-unavailable" };
          const nextCursor = await cursor.encode(page.next);
          if (nextCursor !== null && Array.from(nextCursor).length > 8192) throw new ProjectionTooLargeError();
          const metadata = { source: page.source ?? "web", coverage: "complete",
            observedAt: page.observedAt ?? new Date().toISOString(), nextCursor };
          try {
            const bytes = readResultByteLimit - jsonByteLength({ ...metadata, projection: {} }) + 2;
            const value = projectRead(readProjections[name], page.value, bytes);
            // Keep native labels and applicable reasons addressable: retry
            // from the same History position rather than advancing past text.
            if (name === "read_admin_history" && value.partial && index < sizes.length - 1) continue;
            if (page.revisionText?.kind === "chunk" && value.partial) throw new ProjectionTooLargeError();
            if (page.revisionText?.kind === "list" && Array.isArray(value.projection.items)) {
              const { originalLengths } = page.revisionText;
              value.projection.items.forEach((item, index) => {
                if (isRecord(item) && typeof item.originalContent === "string") {
                  // Replacing false with true can't increase the serialized projection.
                  item.originalContentHasMore = item.originalContent.length < originalLengths[index];
                }
              });
            }
            return { status: "read-ok", code: name, result: { ...metadata, projection: value.projection,
              coverage: page.partial || value.partial ? "partial" : "complete" } };
          } catch (error) {
            if (!(error instanceof ProjectionTooLargeError) || index === sizes.length - 1) throw error;
          }
        }
        throw new ProjectionTooLargeError();
      } catch (error) { return classifyReadFailure(error); }
    },
  };
}
