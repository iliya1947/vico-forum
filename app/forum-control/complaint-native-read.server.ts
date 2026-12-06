// Draft-only native adapter for the isolated single-Complaint planner.
// No route, artifact store, publication receipt, effect, or write authority.
import type { Client } from "pg";
import { createHyperdriveAuthorization } from "../../db/hyperdrive-authorization";
import { createHyperdriveComplaintQueue } from "../../db/hyperdrive-complaint-queue";
import { createHyperdriveComplaintReview } from "../../db/hyperdrive-complaint-review";
import { ComplaintForbiddenError, ComplaintInputError, ComplaintNotFoundError,
  COMPLAINT_REASONS, complaintId, complaintOutcome, complaintText } from "../../db/complaints-domain";
import { effectivePermission } from "../../db/authorization-repository";
import { bestEffortDiscardClient, createWebClient } from "../../db/postgres-deadlines";
import { withForumAdministrativeRestrictions } from "../../db/user-measure-admin-forum";
import type { ComplaintQueueCase } from "../complaints/queue-contract";
import type { ReviewCase } from "../complaints/review-contract";
import { InMemoryLocaleRegistry, type LocaleRegistry } from "../localization/registry";
import { ForumControlDenied, requireLiveForumControlGrant, type ForumControlBinding,
  type ForumControlGrant } from "./delegation-admission.server";
import { loadForumControlGrant, requireRegisteredClientResource } from "./delegation-store.server";
import { forumControlReadScope } from "./oauth-read-scope";

type Args = Record<string, unknown>;
type ComplaintRead = "list_complaint_cases" | "read_complaint_review";
type ClientFactory = (connectionString: string) => Client;
type Fault = (status: "denied" | "stale" | "conflict", code: string) => Error;
type Shape = "text" | "number" | "boolean" | RecordShape | readonly [Shape];
interface RecordShape { readonly [key: string]: Shape }
const shape = (t = "", n = "", b = "", children: RecordShape = {}): RecordShape => ({
  ...Object.fromEntries(t.split(" ").filter(Boolean).map(key => [key, "text"])),
  ...Object.fromEntries(n.split(" ").filter(Boolean).map(key => [key, "number"])),
  ...Object.fromEntries(b.split(" ").filter(Boolean).map(key => [key, "boolean"])), ...children,
});
const user = shape("id name");
const revision = shape("id revisionId originalContent sourceLocale createdAt");
const page = (item: Shape) => shape("", "total page", "hasMore pageLimitReached", { items: [item] });
const queueCase = shape("id state kind topicId postId revisionId topicTitle topicLocale topicDirection excerpt sourceLocale excerptDirection firstReportedAt lastReportedAt",
  "version reportCount automaticPriority priorityOverride priority", "activeElsewhere", { reasons: shape("", COMPLAINT_REASONS.join(" ")) });
const queueShape = shape("", "total page", "hasMore pageLimitReached", { cases: [queueCase] });
const reviewShape = shape("id previousCaseId state kind targetId topicId postId", "version automaticPriority priorityOverride priority independentReporterCount",
  "activeElsewhere targetPresent", {
    reported: revision, current: revision, currentTopicTitle: revision,
    decision: shape("id outcome reasoning createdAt reviewerName"),
    reports: page(shape("id reason explanation createdAt", "", "", { reporter: user })),
    notes: page(shape("id body createdAt", "", "", { author: user })),
    evidence: page(shape("id fileName detectedType path", "byteSize")),
    context: page(shape("id topicId createdAt excerpt sourceLocale", "number", "truncated", { source: revision, author: user })),
    topic: shape("id authorId sectionId bestAnswerPostId duplicateRelationshipId", "", "isPinned isSolved", {
      title: revision, duplicateOf: shape("id"), pendingHelpDuplicateAppeal: shape("id"),
      bestAnswer: shape("id solutionModerationStatus solutionOutdatedReason"),
    }),
  });
const maxPage = 10000;
const maxResultBytes = 60000; // Leave envelope headroom inside the reader's 64 KiB result bound.
const display = new Set("originalContent body excerpt explanation reasoning solutionOutdatedReason topicTitle name reviewerName fileName".split(" "));
const bytes = (value: unknown) => Buffer.byteLength(JSON.stringify(value), "utf8");
function object(value: unknown): value is Args {
  return typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}
function pick(args: unknown, keys: readonly string[], required: readonly string[]): asserts args is Args {
  if (!object(args) || Object.keys(args).some(k => !keys.includes(k)) || required.some(k => !Object.hasOwn(args, k)))
    throw new ComplaintInputError("invalid Complaint adapter arguments");
}
function pageIndex(value: unknown) {
  if (value === undefined) return 0;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1 || value > maxPage + 1)
    throw new ComplaintInputError("invalid Complaint page");
  return value - 1;
}
function oneBased<T extends { page: number; hasMore: boolean }>(native: T) {
  if (!Number.isSafeInteger(native.page) || native.page < 0 || native.page > maxPage || typeof native.hasMore !== "boolean")
    throw new Error("Invalid native Complaint page");
  const pageLimitReached = native.page === maxPage && native.hasMore;
  return { ...native, page: native.page + 1, hasMore: native.hasMore && !pageLimitReached, pageLimitReached };
}
function prefix(value: string, length: number) {
  if (length > 0 && length < value.length && /[\uD800-\uDBFF]/u.test(value[length - 1]) &&
      /[\uDC00-\uDFFF]/u.test(value[length])) length--;
  return value.slice(0, length);
}
function project(shapeValue: RecordShape, value: unknown, partial: boolean, source: "web" | "combined" = "web") {
  const text: Array<{ dst: Args; key: string; value: string }> = [];
  function copy(rule: Shape, input: unknown): unknown {
    if (input === null) return null;
    if (typeof rule === "string") {
      if (rule === "text") {
        if (input instanceof Date && Number.isFinite(input.getTime())) return input.toISOString();
        return typeof input === "string" ? input : undefined;
      }
      if (rule === "number") return typeof input === "number" && Number.isFinite(input) ? input : undefined;
      return typeof input === "boolean" ? input : undefined;
    }
    if (Array.isArray(rule)) {
      if (!Array.isArray(input) || input.length > 200) throw new Error("Invalid native Complaint projection page");
      return input.map(item => {
        const result = copy(rule[0], item);
        if (result == null) throw new Error("Invalid native Complaint projection row");
        return result;
      });
    }
    if (!object(input)) return undefined;
    const dst: Args = {};
    for (const [key, child] of Object.entries(rule)) {
      if (!Object.hasOwn(input, key)) continue;
      const raw = input[key];
      if (child === "text" && typeof raw === "string" && display.has(key)) {
        dst[key] = "";
        text.push({ dst, key, value: raw });
      } else {
        const v = copy(child, raw);
        if (v !== undefined) dst[key] = v;
      }
    }
    return dst;
  }
  const projection = copy(shapeValue, value);
  if (!object(projection)) throw new Error("Invalid native Complaint projection");
  const result = { source, coverage: "complete" as "complete" | "partial",
    observedAt: new Date().toISOString(), nextCursor: null, projection };
  let remaining = maxResultBytes - bytes(result);
  if (remaining < 0) throw new Error("Complaint projection exceeds the structural limit");
  let textBudget = 12000;
  for (const item of text) {
    let low = 0, high = Math.min(item.value.length, 10000, textBudget);
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (bytes(prefix(item.value, mid)) - 2 <= remaining) low = mid;
      else high = mid - 1;
    }
    const kept = prefix(item.value, low);
    item.dst[item.key] = kept;
    textBudget -= kept.length;
    remaining -= bytes(kept) - 2;
    partial ||= kept.length !== item.value.length;
  }
  if (partial) result.coverage = "partial";
  return result;
}

// A fixed, parameterized read. The notification recipient set is the native
// initial-Decision producer's distinct reporters/affected author. No private
// participant identifiers, prose, storage key, or unrestricted rows leave it.
const baselineQuery = `select c.id, c.version, c.state, c.target_id, c.initial_decision_id, c.priority_override,
    exists(select 1 from forum_complaint_appeals a where a.case_id = c.id) as has_appeals,
    (select count(*)::int from (select t.affected_author_id user_id union
       select reporter_user_id from forum_complaints where case_id = c.id) recipients) as recipient_count,
    coalesce((select jsonb_agg(r.reason order by r.reason) from
       (select distinct reason from forum_complaints where case_id = c.id) r),'[]'::jsonb) as reasons
  from forum_complaint_cases c join forum_complaint_targets t on t.id = c.target_id where c.id = $1`;
interface BaselineRow {
  id: string; version: number; state: string; target_id: string; initial_decision_id: string | null;
  priority_override: number | null; has_appeals: boolean; recipient_count: number; reasons: unknown;
}
/** Caller must already own a checked native repeatable snapshot. No begin/commit
 * or additional connection occurs here; the reader is used again at release. */
export async function readNativeInitialComplaintInspection(client: Pick<Client, "query">, userId: string,
  ownerUserId: string, input: unknown, fault: Fault) {
  pick(input, ["caseId", "outcome", "reasoning"], ["caseId", "outcome", "reasoning"]);
  const args = { caseId: complaintId(input.caseId), outcome: complaintOutcome(input.outcome),
    reasoning: complaintText(input.reasoning, 10000)! };
  if (!await effectivePermission(client, userId, "forum.complaint.review", ownerUserId))
    throw new ComplaintForbiddenError();
  const rows = (await client.query<BaselineRow>(baselineQuery, [args.caseId])).rows;
  if (rows.length === 0) throw new ComplaintNotFoundError("case not found");
  if (rows.length !== 1) throw new Error("Invalid native Complaint identity");
  const row = rows[0];
  if (row.state === "resolved") throw fault("stale", "case-no-longer-open");
  if (row.id !== args.caseId || row.state !== "open" || row.initial_decision_id !== null ||
      row.has_appeals !== false || typeof row.target_id !== "string" || !row.target_id || !Number.isSafeInteger(row.version) ||
      row.version < 1 || ![null, 1, 2, 3].includes(row.priority_override) || !Number.isSafeInteger(row.recipient_count) ||
      row.recipient_count < 1 || !Array.isArray(row.reasons) || row.reasons.length < 1 ||
      row.reasons.length > COMPLAINT_REASONS.length || new Set(row.reasons).size !== row.reasons.length ||
      row.reasons.some(reason => !COMPLAINT_REASONS.includes(reason)))
    throw new Error("Invalid native Complaint baseline");
  return { args, baseline: { caseId: row.id, caseVersion: row.version, caseState: "open", targetId: row.target_id,
    initialDecisionId: null, initialOutcome: null, priorityOverride: row.priority_override, appeals: "[]",
    reasons: JSON.stringify(row.reasons), recipientCount: row.recipient_count, settingsVersion: null, weights: null } };
}

function presentQueue(native: Awaited<ReturnType<ReturnType<typeof createHyperdriveComplaintQueue>["readQueue"]>>,
  registry: LocaleRegistry, degraded: boolean, fromCanonicalRegistry: boolean) {
  function decorate(item: ComplaintQueueCase) {
    const direction = (locale: string) => locale === "und" ? "auto" : registry.find(locale)?.locale.direction ?? "auto";
    return { ...item, topicDirection: direction(item.topicLocale), excerptDirection: direction(item.sourceLocale) };
  }
  const page = oneBased({ ...native, cases: native.cases.map(decorate) });
  return project(queueShape, page, page.pageLimitReached || (degraded && page.cases.length > 0), fromCanonicalRegistry ? "combined" : "web");
}
function presentReview(native: ReviewCase) {
  const reports = oneBased(native.reports), notes = oneBased(native.notes);
  const evidence = oneBased(native.evidence), context = oneBased(native.context);
  return project(reviewShape, { ...native, reports, notes, evidence, context },
    [reports, notes, evidence, context].some(p => p.pageLimitReached));
}

/**
 * Connect only from a native Request handler after current bearer introspection.
 * initialGrant, binding, connection string, and fault factory are server-owned,
 * never tool arguments. The fresh grant/session/registration check here is not
 * a substitute for checking the bearer and publication provenance again before
 * releasing a stored result. bind() has no read_task_status/artifact support.
 */
export function createNativeComplaintPlanningReaders(options: {
  connectionString: string;
  binding: ForumControlBinding & { redirectUri: string };
  fault: Fault;
  clientFactory?: ClientFactory;
  readLocaleRegistry?: () => Promise<{ registry: LocaleRegistry; degraded: boolean }>;
}) {
  const { connectionString, fault, readLocaleRegistry, clientFactory = createWebClient } = options;
  const binding = Object.freeze({ ...options.binding });
  async function withClient<T>(work: (client: Client) => Promise<T>) {
    const client = clientFactory(connectionString);
    try { await client.connect(); return await work(client); }
    finally { bestEffortDiscardClient(client); }
  }
  async function translate<T>(operation: () => Promise<T>) {
    try { return await operation(); }
    catch (error) {
      if (error instanceof ForumControlDenied || error instanceof ComplaintForbiddenError || error instanceof ComplaintNotFoundError)
        throw fault("denied", "resource-unavailable");
      if (error instanceof ComplaintInputError) throw fault("conflict", "invalid-filter-or-input");
      throw error;
    }
  }

  return function bind(initialGrant: ForumControlGrant) {
    const { id: grantId, userId, sessionId } = initialGrant;
    const identity = Object.freeze({ grantId, userId, sessionId });
    async function requireCurrent(client: Client) {
      const fresh = await loadForumControlGrant(client, grantId);
      if (!fresh || fresh.id !== grantId || fresh.userId !== userId || fresh.sessionId !== sessionId)
        throw new ForumControlDenied();
      await requireLiveForumControlGrant(client, binding, fresh, forumControlReadScope);
      await requireRegisteredClientResource(client, binding, false);
    }
    return Object.freeze({
      ...identity,
      async project(tool: ComplaintRead, args: unknown) {
        return translate(async () => {
          if (tool !== "list_complaint_cases" && tool !== "read_complaint_review")
            throw new ComplaintInputError("unsupported Complaint read");
          await withClient(requireCurrent);
          // Prefer exactly the native web queue/detail service and its current
          // permission snapshot instead of recreating review or exposing SQL.
          const raw = createHyperdriveAuthorization(connectionString, undefined, binding.ownerUserId);
          const authorization = withForumAdministrativeRestrictions(raw, connectionString, undefined, binding.ownerUserId);
          let result;
          if (tool === "list_complaint_cases") {
            pick(args, ["page"], []);
            const native = await createHyperdriveComplaintQueue(connectionString, authorization, undefined, binding.ownerUserId)
              .readQueue(userId, pageIndex(args.page));
            const loaded = native.cases.length && readLocaleRegistry ? await readLocaleRegistry()
              : { registry: new InMemoryLocaleRegistry(), degraded: true };
            result = presentQueue(native, loaded.registry, loaded.degraded, Boolean(native.cases.length && readLocaleRegistry));
          } else {
            pick(args, ["caseId", "reports", "notes", "evidence", "context"], ["caseId"]);
            const native = await createHyperdriveComplaintReview(connectionString, authorization, undefined, binding.ownerUserId)
              .read(userId, complaintId(args.caseId), { reports: pageIndex(args.reports), notes: pageIndex(args.notes),
                evidence: pageIndex(args.evidence), context: pageIndex(args.context) });
            result = presentReview(native);
          }
          await withClient(requireCurrent);
          return result;
        });
      },
      async inspect(input: unknown) {
        return translate(async () => {
          const inspected = await withClient(async client => {
            await client.query("begin transaction isolation level repeatable read read only");
            try {
              await requireCurrent(client);
              const value = await readNativeInitialComplaintInspection(client, userId, binding.ownerUserId, input, fault);
              await client.query("commit");
              return value;
            } catch (error) {
              try { await client.query("rollback"); } catch { /* preserve original failure */ }
              throw error;
            }
          });
          // Recheck newer DB state after releasing the baseline snapshot.
          await withClient(requireCurrent);
          return inspected;
        });
      },
    });
  };
}

// Same-transaction release reconstruction reuses the exact original projector.
export { presentQueue as projectNativeComplaintQueue, presentReview as projectNativeComplaintReview };
