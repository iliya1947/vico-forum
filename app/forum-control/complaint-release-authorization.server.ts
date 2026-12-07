// Draft-only release guard. Never mount it as a route or use it to execute a plan.
// The ledger must have already checked current bearer and publication provenance;
// those external checks must remain outside this owned native transaction.
import type { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { effectivePermission } from "../../db/authorization-repository";
import { complaintId } from "../../db/complaints-domain";
import { readComplaintQueue } from "../../db/complaint-queue-read";
import { readComplaintReviewInTx } from "../../db/complaint-review-read";
import type { ReviewCase } from "../complaints/review-contract";
import type { AuthLifecycleTransaction } from "../auth/lifecycle-transaction.server";
import { InMemoryLocaleRegistry } from "../localization/registry";
import { requireLockedForumControlGrant, type ForumControlBinding } from "./delegation-admission.server";
import { loadForumControlGrant, requireRegisteredClientResource } from "./delegation-store.server";
import { forumControlReadScope } from "./oauth-read-scope";
import { projectNativeComplaintQueue, projectNativeComplaintReview,
  readNativeInitialComplaintInspection } from "./complaint-native-read.server";

type Obj = Record<string, unknown>;
type Scope = Readonly<{ grantId: string; userId: string; sessionId: string }>;
const readable = new Set(["list_complaint_cases", "read_complaint_review"]);
const planned = new Set(["inspect_decide_complaint", "prepare_task", "read_task_status"]);
const failureCodes = new Set(["resource-unavailable", "current-grant-unavailable", "invalid-filter-or-input",
  "case-no-longer-open", "inspection-changed", "unsupported-planning-mode", "inspection-unavailable",
  "task-unavailable", "invalid-cursor-or-filter", "invalid-retained-task", "invalid-retained-inspection",
  "canonical-reader-unavailable", "invalid-native-baseline"]);
const failed = new Set(["denied", "stale", "conflict", "unavailable"]);
const uuid = (value: unknown): value is string => typeof value === "string" &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const identity = (value: unknown): value is string => typeof value === "string" && value.length > 0 &&
  value.length <= 512 && value.trim() === value;
const obj = (value: unknown): value is Obj => value !== null && typeof value === "object" &&
  Object.getPrototypeOf(value) === Object.prototype;
const exact = (value: unknown, keys: readonly string[]): value is Obj => obj(value) &&
  Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
function optional(value: unknown, allowed: readonly string[], required: readonly string[]): value is Obj {
  return obj(value) && Object.keys(value).every(k => allowed.includes(k)) && required.every(k => Object.hasOwn(value, k));
}
function pageIndex(value: unknown) {
  if (value === undefined) return 0;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1 || value > 10001)
    throw new TypeError("Invalid retained Complaint page");
  return value - 1;
}
function normalizeTime(value: unknown) {
  return typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/u.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}
function canonical(value: unknown, depth = 0): string {
  if (depth > 32) throw new TypeError("Invalid retained Complaint depth");
  if (obj(value)) return "{" + Object.keys(value).sort().map(key =>
    JSON.stringify(key) + ":" + canonical(value[key], depth + 1)).join(",") + "}";
  if (Array.isArray(value) && Object.keys(value).length === value.length)
    return "[" + Array.from(value, item => canonical(item, depth + 1)).join(",") + "]";
  if (value === null || typeof value === "string" || typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value))) return JSON.stringify(value);
  throw new TypeError("Invalid retained Complaint structure");
}
function equalProjection(stored: unknown, fresh: unknown) {
  const keys = ["source", "coverage", "observedAt", "nextCursor", "projection"];
  if (!exact(stored, keys) || !exact(fresh, keys) || stored.source !== "web" || fresh.source !== "web" ||
      !["complete", "partial"].includes(stored.coverage as string) || stored.coverage !== fresh.coverage ||
      stored.nextCursor !== null || fresh.nextCursor !== null ||
      !normalizeTime(stored.observedAt) || !normalizeTime(fresh.observedAt) ||
      !obj(stored.projection) || !obj(fresh.projection)) return false;
  // This is the only clock in the projection envelope that may change.
  // Native nested timestamps, pagination, optional identities, and all other
  // projected values are compared exactly; fresh content is never substituted.
  const original = canonical(stored.projection), now = canonical(fresh.projection);
  return Buffer.byteLength(original, "utf8") <= 60000 && original === now;
}

/**
 * Supply the exact native owner Client and lifecycle for the ledger's owning
 * transaction. The transaction starter must set REPEATABLE READ or SERIALIZABLE
 * before the first snapshot/lock; this helper checks rather than changing it.
 *
 * No I/O except queries over that exact already-owned DB connection. A fresh
 * current/same-snapshot native read is required; ordinary Hyperdrive reader
 * callbacks opening another pool/client are deliberately not accepted.
 * Locale-registry-enriched results are denied because their source is another
 * storage snapshot; the web-only bootstrap profile is the compatible path.
 * A positive inspection can be checked against the exact immutable artifact
 * of its own independently verified receipt. Positive prepared/task receipts
 * are denied: the same-transaction link to their earlier independently
 * verified source artifacts is not established by this helper.
 */
export function createComplaintReleaseAuthorization(options: {
  client: Client;
  lifecycle: AuthLifecycleTransaction;
  binding: ForumControlBinding & { redirectUri: string };
}) {
  const { client, lifecycle } = options;
  const binding = Object.freeze({ ...options.binding });

  async function requireCurrent(scope: Scope) {
    await requireLockedForumControlGrant(client, lifecycle, binding, scope.grantId,
      { userId: scope.userId, sessionId: scope.sessionId },
      (connection, id) => loadForumControlGrant(connection, id, true), forumControlReadScope);
    await requireRegisteredClientResource(client, binding, true);
  }
  const has = (actor: string, permission: Parameters<typeof effectivePermission>[2]) =>
    effectivePermission(client, actor, permission, binding.ownerUserId);

  return async function authorizeProjection(connection: Client, expected: Scope, snapshot: unknown): Promise<boolean> {
    if (connection !== client || !optional(expected, ["grantId", "userId", "sessionId"], ["grantId", "userId", "sessionId"]) ||
        !identity(expected.grantId) || !identity(expected.userId) || !identity(expected.sessionId) ||
        !optional(snapshot, ["tool", "request", "result", "artifact"], ["tool", "request", "result"]) ||
        typeof snapshot.tool !== "string" || !(readable.has(snapshot.tool) || planned.has(snapshot.tool)) ||
        !exact(snapshot.request, ["version","tool","requestId","arguments"]) || snapshot.request.version !== 1 ||
        snapshot.request.tool !== snapshot.tool || !uuid(snapshot.request.requestId) || !obj(snapshot.request.arguments) ||
        !obj(snapshot.result) || snapshot.result.requestId !== snapshot.request.requestId) return false;
    const scope = Object.freeze({ grantId: expected.grantId, userId: expected.userId, sessionId: expected.sessionId });
    try {
      lifecycle.assertConnection(connection);
      if (!lifecycle.ownsCurrentWork()) return false;
      const level = (await client.query<{ transaction_isolation: string }>("show transaction_isolation")).rows;
      if (level.length !== 1 || !["repeatable read", "serializable"].includes(level[0]?.transaction_isolation)) return false;
      await requireCurrent(scope);
      if (!await has(scope.userId, "forum.complaint.review")) return false;

      const op = readable.has(snapshot.tool) ? snapshot.tool : snapshot.tool === "inspect_decide_complaint" ? "decide_complaint" : null;
      const basicKeys = ["requestId", "status", "code", ...(op === null ? [] : ["op"])];
      if (op !== null && snapshot.result.op !== op) return false;
      if (typeof snapshot.result.status === "string" && failed.has(snapshot.result.status)) {
        // A closed native negative status carries no protected data.
        if (Object.hasOwn(snapshot, "artifact") || !exact(snapshot.result, basicKeys) || typeof snapshot.result.code !== "string" ||
            !failureCodes.has(snapshot.result.code)) return false;
        await requireCurrent(scope);
        return true;
      }
      if (snapshot.tool === "inspect_decide_complaint" && snapshot.result.status === "read-ok") {
        if (snapshot.result.code !== "inspection" || !exact(snapshot.result, [...basicKeys, "inspection"]) ||
            !obj(snapshot.result.inspection) || !uuid(snapshot.result.inspection.inspectionId)) return false;
        const inspectionId = snapshot.result.inspection.inspectionId;
        // This lookup is scoped to the current release request, not any object
        // ID from the tool. Only ledger.readVerified may call this guard; its
        // fresh out-of-transaction proof is checked against this same row.
        const rows = (await client.query<{ artifact: unknown; result: unknown }>(
          "select artifact,result from forum_control_request where grant_id=$1 and owner_id=$2 and session_id=$3" +
          " and id=$4 and tool='inspect_decide_complaint' and artifact_id=$5" +
          " and artifact_expires_at>clock_timestamp() and finished_at is not null" +
          " and accepted_at is not null and receipt_comment_id is not null and outcome='read-ok' and outcome_code='inspection'",
          [scope.grantId, scope.userId, scope.sessionId, snapshot.request.requestId, inspectionId])).rows;
        if (rows.length !== 1 || canonical(rows[0].result) !== canonical(snapshot.result)) return false;
        const step = rows[0].artifact;
        if (!exact(step, ["kind","inspectionId","observedAt","args","baseline"]) || step.kind !== "inspection" ||
            step.inspectionId !== inspectionId || !normalizeTime(step.observedAt) ||
            (Object.hasOwn(snapshot, "artifact") && canonical(snapshot.artifact) !== canonical(step))) return false;
        const native = await readNativeInitialComplaintInspection(client, scope.userId, binding.ownerUserId,
          snapshot.request.arguments, (_status, code) => new Error(code));
        if (canonical(native.args) !== canonical(step.args) || canonical(native.baseline) !== canonical(step.baseline))
          return false;
        const b = native.baseline;
        const visible = { inspectionId, op: "decide_complaint", args: native.args, observedAt: step.observedAt,
          target: { kind: "complaint-case", id: native.args.caseId },
          summary: "Record the prepared initial Complaint decision.",
          preconditions: ["caseVersion","caseState","initialDecisionId","initialOutcome"].map(name =>
            ({ name, value: b[name as "caseVersion" | "caseState" | "initialDecisionId" | "initialOutcome"] }))
            .concat([{ name: "currentPriorityOverride", value: b.priorityOverride },
              { name: "notificationRecipients", value: b.recipientCount }]),
          consequences: ["Records the immutable initial Decision and closes this Case; no sanction or content action is performed.",
            "Creates one result notification for each of " + b.recipientCount + " distinct actual reporters/affected author.",
            "The affected author and reporters on this Case can read the Decision reasoning in their protected Case result; it is not public."] };
        if (canonical(visible) !== canonical(snapshot.result.inspection)) return false;
        await requireCurrent(scope);
        return true;
      }
      if (Object.hasOwn(snapshot, "artifact") || !readable.has(snapshot.tool) || snapshot.result.status !== "read-ok" || snapshot.result.code !== "overview" ||
          !exact(snapshot.result, [...basicKeys, "result"]) || !obj(snapshot.result.result) ||
          snapshot.result.result.source !== "web") return false;

      // drizzle(client) reuses the owning native transaction connection. Never
      // call db.transaction() here; a nested BEGIN/COMMIT would end that scope.
      const db = drizzle(client);
      const args = snapshot.request.arguments;
      let fresh;
      if (snapshot.tool === "list_complaint_cases") {
        if (!optional(args, ["page"], [])) return false;
        const native = await readComplaintQueue(db, scope.userId, pageIndex(args.page));
        fresh = projectNativeComplaintQueue(native, new InMemoryLocaleRegistry(), true, false);
      } else {
        if (!optional(args, ["caseId", "reports", "notes", "evidence", "context"], ["caseId"])) return false;
        const permissions: ReviewCase["permissions"] = {
          identity: await has(scope.userId, "forum.complaint.reporterIdentity.read"),
          pin: await has(scope.userId, "forum.topic.pin"),
          solution: await has(scope.userId, "forum.solution.manageAny"),
          duplicate: await has(scope.userId, "forum.helpDuplicate.manage"),
          sourceLocale: await has(scope.userId, "forum.sourceLocale.correctAny"),
          solutionModeration: false,
        };
        permissions.solutionModeration = permissions.solution;
        const native = await readComplaintReviewInTx(db, complaintId(args.caseId), scope.userId, {
          reports: pageIndex(args.reports), notes: pageIndex(args.notes),
          evidence: pageIndex(args.evidence), context: pageIndex(args.context),
        }, permissions.identity, permissions.duplicate, permissions);
        fresh = projectNativeComplaintReview(native);
      }
      if (!equalProjection(snapshot.result.result, fresh)) return false;
      await requireCurrent(scope);
      return true;
    } catch {
      // No SQL/error detail, projection or proof material leaves the guard.
      return false;
    }
  };
}
