import { debitControlBudget, controlBudgetLimit, defaultControlRequestLimit } from "./budget.server";
import { createActionsRecoveryVerifier, type ActionsRecoveryBinding } from "./recovery.server";
import type { AuthRuntime } from "../auth/request-context";
import { createWebClient, bestEffortDiscardClient } from "../../db/postgres-deadlines";
import { ForumControlDenied, type ForumControlGrant, type ForumControlScope } from "./delegation-admission.server";
import { admitForumControlAccessToken, loadForumControlGrant } from "./delegation-store.server";
import type { ForumControlOAuthConfig } from "./oauth-provider.server";
import { createAdminOverviewReader } from "./admin-overview.server";
import { classifyReadFailure, createCanonicalReads, requiresReadProjectionRevalidation, revalidateReadResult, type ReadFailure, type ControlReadConfig } from "./canonical-reads.server";
import { createPreflight } from "./preflight.server";
import { isReadToolName } from "./read-tool-contract";
import { PostgresOverviewRequests, RequestIdConflict, TopicFlagWriteRejected, isTaskProgressObservation,
  requestPublicationReady, requestPublicationUnconfirmed, requestPublicationObserved,
  type OverviewRequestRow, type OverviewOutcome, type WriteTerminalStatus, type TaskProgress, type PlannedTarget } from "./request-store.server";
import { ensureReceiptComment, verifyRequestWebhook, type GitHubInboxBinding, type GitHubInboxClient } from "./github-transport.server";
import { decodeTransportJson, exactKeys, InvalidTransportInput, isJsonPost, isTransportUuid,
  inspectionOperation, isReadTransportRequest, readBoundedBody, forumControlRequestByteLimit, type InboxEnvelope } from "./transport-wire.server";
import { forumControlScopes, plannedWriteObservationStatuses } from "./write-tool-contract";
import { isTopicFlagWriteRequest, isTopicFlagWriteTool, type TopicFlagWriteRequest } from "./pin-command.server";
import { taskProgressPage } from "./task-progress.server";
import { describeTargetProgress, observeTaskPageTransport, receiptCheckFailure, type TaskStepObservation } from "./task-progress-status";
import { createTransportDiagnostics, transportHttpFailure, transportResultFailure, type TransportDiagnosticSink,
  type TransportFailure, type TransportPhase } from "./transport-telemetry.server";

const root = "/api/forum-control/";
const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
export function isForumControlIngress(path: string): boolean { return path.startsWith(root); }
type Defer = (task: Promise<void>) => void;
export type OverviewIngress = (request: Request, defer?: Defer) => Promise<Response>;

export interface OverviewIngressConfig extends Omit<ControlReadConfig, "ownerUserId" | "cursorSecret"> {
  readonly origin: string;
  readonly oauth: ForumControlOAuthConfig;
  readonly inbox: GitHubInboxBinding;
  readonly webhookSecret: string;
  readonly clientSecret: string;
  readonly connectionString: string;
  readonly auth: AuthRuntime;
  readonly github: GitHubInboxClient;
  readonly requestLimitPerDay?: number;
  readonly transportDiagnosticSink?: TransportDiagnosticSink;
  /** Absent by default; trusted composition only after a verified $0 hard stop. */
  readonly recovery?: { binding: ActionsRecoveryBinding; limitPerDay: number; jwksFetch?: typeof fetch };
}
function envelope(row: OverviewRequestRow, kind: InboxEnvelope["kind"]): InboxEnvelope {
  return { version: 1, kind, ref: kind === "request" ? row.requestRef : row.receiptRef, requestId: row.id };
}
function pendingRequestCode(row: OverviewRequestRow): string {
  if (row.startedAt) return "started";
  if (row.acceptedAt) return "accepted";
  if (row.code === requestPublicationReady) return requestPublicationReady;
  return row.code === requestPublicationObserved ? "registered" : requestPublicationUnconfirmed;
}
type Status = "pending" | "read-ok" | WriteTerminalStatus | "outcome-unknown" | "skipped";
// Internal scalar classification; don't parse or copy the response body.
const protocolFailures = new WeakMap<Response, TransportFailure>();
function protocolResponse(response: Response, code: string): Response {
  const failure = code === "unexpected-read-failure" ? "execution-unavailable" : transportResultFailure(code);
  if (failure) protocolFailures.set(response, failure);
  return response;
}
function reply(id: string, status: Status, code: string, statusOnly = false, published?: OverviewOutcome, tool = "read_admin_overview") {
  const inspection = inspectionOperation(tool);
  const planning = tool === "prepare_task" || tool === "read_task_status";
  const field = inspection ? "inspection" : planning ? "task" : "result";
  const receipt = { requestId: id, ...(!planning ? { op: inspection ?? tool } : {}), status, code,
    ...(published?.status === "read-ok" ? { [field]: published.result } : {}) };
  if (!statusOnly) return protocolResponse(Response.json(receipt, { headers }), code);
  const transport = published ? "published" : status === "pending" ? "pending"
    : status === "outcome-unknown" ? "outcome-unknown" : "unavailable";
  return protocolResponse(Response.json({ requestId: id, transport, status, code, ...(published ? { receipt } : {}) }, { headers }), code);
}
type WriteObservation = { status: Exclude<Status, "read-ok">; code: string; receipt?: Record<string, unknown>; plannedTarget?: PlannedTarget };
function writeReply(row: { id: string; taskId: string; commandId?: string; tool: string }, value: WriteObservation,
  statusOnly: boolean, observationRequestId = row.id) {
  const { status, code, receipt, plannedTarget } = value;
  const transport = receipt ? "published" : status === "pending" ? "pending"
    : status === "outcome-unknown" ? "outcome-unknown" : "unavailable";
  const identity = { taskId: row.taskId, ...(row.commandId ? { commandId: row.commandId } : {}), op: row.tool };
  return protocolResponse(Response.json(statusOnly ? {
    requestId: receipt || plannedTarget ? row.id : observationRequestId, transport, status, code,
    ...(receipt ? { receipt } : plannedTarget ? { ...identity, plannedTarget } : {}),
  } : receipt ?? { requestId: row.id, ...identity, status, code, ...(plannedTarget ? { plannedTarget } : {}) }, { headers }), code);
}
function reject(status: number) { return new Response(null, { status, headers }); }

/** The production default supplies no ingress. The local fixture supplies a
 * fixed origin, native auth runtime, private inbox and fake GitHub HTTP seam.
 * There is no model-controlled URL, database connection or generic executor. */
export function createOverviewIngress(config: OverviewIngressConfig): OverviewIngress {
  if (new URL(config.origin).origin !== config.origin || new URL(config.oauth.issuer).origin !== config.origin ||
      config.inbox.repositoryId !== config.oauth.repositoryId || !config.clientSecret || !config.webhookSecret)
    throw new Error("Invalid forum control ingress binding");
  const diagnostics = createTransportDiagnostics(config.transportDiagnosticSink);
  const requestLimit = controlBudgetLimit(config.requestLimitPerDay ?? defaultControlRequestLimit, 10000);
  const recovery = config.recovery;
  if (recovery) {
    controlBudgetLimit(recovery.limitPerDay, 10);
    if (!config.github.dispatchRecovery) throw new Error("Missing recovery transport");
  }
  const verifyRunner = recovery && createActionsRecoveryVerifier(config.inbox, recovery.binding,
    config.origin + root + "actions", recovery.jwksFetch);
  const reader = createAdminOverviewReader(config.connectionString, config.oauth.ownerUserId);
  const canonical = () => createCanonicalReads({ ...config, cursorSecret: config.webhookSecret, ownerUserId: config.oauth.ownerUserId });
  async function withDb<T>(work: (db: ReturnType<typeof createWebClient>, store: PostgresOverviewRequests) => Promise<T>): Promise<T> {
    const db = createWebClient(config.connectionString);
    try { await db.connect(); return await work(db, new PostgresOverviewRequests(db, config.oauth)); }
    finally { bestEffortDiscardClient(db); }
  }
  const storage = <T>(work: (store: PostgresOverviewRequests) => Promise<T>) => withDb((_db, store) => work(store));

  async function admit(request: Request, scope: ForumControlScope = forumControlScopes.read): Promise<ForumControlGrant> {
    const token = /^Bearer ([A-Za-z0-9_-]{1,2048})$/i.exec(request.headers.get("Authorization") ?? "")?.[1];
    if (!token || request.headers.has("Cookie")) throw new ForumControlDenied();
    const response = await config.auth.handle(new Request(config.oauth.issuer + "/oauth2/introspect", {
      method: "POST", body: new URLSearchParams({ client_id: config.oauth.clientId,
        client_secret: config.clientSecret, token, token_type_hint: "access_token" }),
    }));
    if ([400, 401, 403].includes(response.status)) throw new ForumControlDenied();
    if (!response.ok) throw new Error("OAuth introspection unavailable");
    const claims = decodeTransportJson(await readBoundedBody(response, 16384));
    return withDb(db => admitForumControlAccessToken(db, config.oauth, token, claims, scope));
  }

  async function withPlannedTarget(request: Request, expected: ForumControlGrant, scope: ForumControlScope,
    step: Pick<TopicFlagWriteRequest, "tool" | "arguments">, state: WriteObservation): Promise<WriteObservation> {
    if (state.receipt || state.code === "receipt-expired" ||
        !plannedWriteObservationStatuses.some(status => status === state.status)) return state;
    try {
      const grant = await admit(request, scope);
      if (grant.id !== expected.id || grant.userId !== expected.userId || grant.sessionId !== expected.sessionId) return state;
      const plannedTarget = await storage(store => store.inspectPreparedWriteIdentity(step, grant, scope));
      return plannedTarget ? { ...state, plannedTarget } : state;
    } catch {
      // Optional correlation may be unavailable. Never replace the
      // independently observed status, or fall back to a retained payload.
      return state;
    }
  }

  async function publishRequest(request: Request, row: OverviewRequestRow, grant: ForumControlGrant,
    canonicalSubmission: boolean): Promise<void> {
    if (isTaskProgressObservation(row) || row.acceptedAt || row.expired) return;
    const message = envelope(row, "request");
    const confirm = async (current: ForumControlGrant, previous: typeof requestPublicationUnconfirmed | null) => {
      try { await storage(store => store.confirmRequestPublication(row.id, current, row.requestRef, previous)); }
      catch (error) {
        if (error instanceof ForumControlDenied) throw error;
        // This marker is only an observation. A fresh status read may already
        // see an acceptance or a receipt, even if recording the marker failed.
      }
    };
    if (row.code === requestPublicationReady) {
      if (!canonicalSubmission) return; // Aliases only observe their canonical request.
      let send: () => Promise<string>;
      try {
        send = config.github.prepareRequestPublication
          ? await config.github.prepareRequestPublication(message)
          : () => config.github.publish(message);
      } catch {
        // No comment POST was invoked. The already durable readiness marker
        // remains eligible for the same canonical request on retry.
        return;
      }
      const current = await admit(request, row.commandId ? forumControlScopes.write : forumControlScopes.read);
      if (current.id !== grant.id || current.userId !== grant.userId || current.sessionId !== grant.sessionId) throw new ForumControlDenied();
      if (!await storage(store => store.reserveRequestPublication(row.id, current, row.requestRef))) return;

      let published: string;
      try { published = await send(); }
      catch {
        // Once the POST may have started, even a timeout, rejected response,
        // malformed ACK or later bounded miss cannot authorize another send.
        return;
      }
      if (published) await confirm(current, requestPublicationUnconfirmed);
      return;
    }
    if (row.code === null || row.code === requestPublicationUnconfirmed) {
      let found: string | null;
      try { found = await config.github.find(message, row.createdAt); }
      catch { return; }
      // The adapter verifies exact App/envelope provenance; a bounded miss
      // leaves the persisted state unchanged. It is not proof of non-delivery.
      const previous = row.code;
      if (found) await confirm(grant, previous);
    }
  }

  // Receipt publication is not request delivery and cannot grant a claim.
  async function publishReceipt(row: OverviewRequestRow, grant: ForumControlGrant,
    scope: ForumControlScope = forumControlScopes.read): Promise<string | null> {
    const current = await storage(store => store.inspect(row.id, grant, scope === forumControlScopes.read, scope));
    if (!current || (current.commandId ? current.receiptExpired : current.expired) || !current.finishedAt) return null;
    return ensureReceiptComment(config.github, envelope(current, "receipt"), current.finishedAt,
      current.receiptCommentId, async id => {
        const recorded = await storage(store => store.recordReceiptPublication(current.id, grant, current.receiptRef,
          id, current.receiptCommentId, scope));
        return recorded?.receiptCommentId ?? null;
      });
  }

  async function execute(row: OverviewRequestRow, reportUnconfirmed: () => Promise<void>,
    reportUnexpectedRead: () => Promise<void>): Promise<void> {
    const claimed = await storage(store => store.claim(row.id));
    if (!claimed) return;
    if (claimed.commandId) {
      let finished: OverviewRequestRow | null;
      try { finished = await withDb((db, store) => store.completeTopicFlag(claimed, db)); }
      catch {
        // Fresh connection only: the completing Client may have lost COMMIT
        // acknowledgement. The marker never overwrites a terminal receipt.
        await storage(store => store.noteUncertain(claimed)).catch(() => undefined);
        await reportUnconfirmed();
        return;
      }
      if (finished) {
        const grant = await withDb(db => loadForumControlGrant(db, finished.grantId));
        if (grant) await publishReceipt(finished, grant, forumControlScopes.write);
      }
      return;
    }
    if (claimed.tool === "read_admin_overview") {
      let grant: ForumControlGrant | undefined;
      const finished = await storage(store => store.completeOverview(row.id, async current => {
        grant = current;
        try { return await reader.read(current); }
        catch (error) { return classifyReadFailure(error); }
      }));
      if (finished?.code === "unexpected-read-failure") await reportUnexpectedRead();
      if (finished && grant) await publishReceipt(finished, grant);
      return;
    }
    const context = await storage(store => store.readClaimed(row.id));
    if (!context) return;
    const { grant, request } = context;
    const outcome = await (async (): Promise<OverviewOutcome> => {
      try {
        const reads = canonical();
        if (isReadToolName(request.tool) && request.tool !== "read_admin_overview")
          return await reads.read(request.tool, request.arguments, grant);
        const plan = createPreflight(reads, config.webhookSecret);
        return await storage(store => plan(request, grant, store.readArtifact.bind(store)));
      } catch (error) { return classifyReadFailure(error); }
    })();
    const finished = await storage(store => store.completeOverview(row.id, async () => outcome));
    if (finished?.code === "unexpected-read-failure") await reportUnexpectedRead();
    if (finished) await publishReceipt(finished, grant);
  }

  function executeObserved(row: OverviewRequestRow, phase: "webhook" | "actions"): Promise<void> {
    const started = performance.now();
    return execute(row, () => diagnostics(phase, "execution-unconfirmed", started, row.receiptRef),
      () => diagnostics(phase, "execution-unavailable", started, row.receiptRef))
      .catch(() => diagnostics(phase, "execution-unavailable", started, row.receiptRef));
  }

  async function observeWrite(request: Request, row: OverviewRequestRow, grant: ForumControlGrant,
    scope: ForumControlScope): Promise<WriteObservation> {
    if (row.receiptExpired) return { status: "stale", code: "receipt-expired" };
    if (!row.finishedAt && row.expired) {
      if (!row.startedAt) return { status: "stale", code: "delivery-expired" };
      // Close a provably uncommitted expired attempt under its own locks.
      // If the first executor still owns them, do not guess the result.
      try {
        const reconciled = await storage(store => store.reconcileExpiredWrite(row.id, grant, scope));
        if (reconciled) row = reconciled;
      } catch (error) {
        if (error instanceof ForumControlDenied) throw error;
        return { status: "outcome-unknown", code: "expired-attempt-unconfirmed" };
      }
      if (!row.finishedAt) return { status: "outcome-unknown", code: "expired-attempt-unconfirmed" };
    }
    if (!row.finishedAt) return row.code === "write-unconfirmed"
      ? { status: "outcome-unknown", code: "write-unconfirmed" }
      : { status: "pending", code: pendingRequestCode(row) };
    let commentId: string | null;
    try { commentId = await publishReceipt(row, grant, scope); }
    catch (error) {
      if (error instanceof ForumControlDenied) throw error;
      return receiptCheckFailure(scope === forumControlScopes.read, "receipt-unavailable");
    }
    if (!commentId) return receiptCheckFailure(scope === forumControlScopes.read, "receipt-unverified");
    const current = await admit(request, scope);
    const receipt = await storage(store => store.readPublishedWrite(row.id, current, row.receiptRef, commentId!, scope));
    if (!receipt) return { status: "outcome-unknown", code: "result-unavailable" };
    if (receipt.status !== row.outcome || typeof receipt.code !== "string" || !row.outcome || row.outcome === "read-ok")
      return { status: "outcome-unknown", code: "receipt-state-changed" };
    return { status: row.outcome, code: receipt.code, receipt };
  }

  async function taskProgress(request: Request, progress: TaskProgress, grant: ForumControlGrant,
    cursor: unknown, observationId: string, statusOnly: boolean): Promise<Response> {
    const page = await taskProgressPage(config.webhookSecret, grant.id, progress, cursor).catch(error => {
      if (error instanceof InvalidTransportInput) throw new TopicFlagWriteRejected("conflict", "invalid-task-cursor");
      throw error;
    });
    const targets: { targetIndex: number; steps: (Record<string, unknown> & TaskStepObservation)[] }[] = [];
    const observations: (WriteObservation | { status: "not-dispatched"; code: "not-dispatched"; receipt?: never })[] = [];
    const targetStepCounts = new Map<number, number>();
    const targetObservations = new Map<number, TaskStepObservation[]>();
    // Count off-page coordinates, never their outcomes.
    for (const step of progress.steps)
      targetStepCounts.set(step.targetIndex, (targetStepCounts.get(step.targetIndex) ?? 0) + 1);
    let phaseFailure: string | undefined;
    const displaySteps = new Set<string>();
    for (const step of page.steps) {
      const state: typeof observations[number] = step.row
        ? await observeWrite(request, step.row, grant, forumControlScopes.read)
        : step.skipped ? { status: "skipped", code: "previous-step-blocked" }
          : { status: "not-dispatched", code: "not-dispatched" };
      observations.push(state);
      const group = targetObservations.get(step.targetIndex);
      if (group) group.push(state);
      else targetObservations.set(step.targetIndex, [state]);
      if (!state.receipt && state.code !== "receipt-expired") displaySteps.add(step.targetIndex + ":" + step.stepIndex);
      if (!phaseFailure && transportResultFailure(state.code)) phaseFailure = state.code;
    }
    const transport = observeTaskPageTransport(observations);
    // Recheck current admission after network IO; if the manifest/grant
    // expired or changed during observation, do not issue the old page.
    const current = await admit(request);
    if (current.id !== grant.id) throw new ForumControlDenied();
    const fresh = await storage(store => store.inspectTaskProgress(progress.taskId, current, displaySteps));
    if (!fresh || fresh.digest !== progress.digest || fresh.coverage !== progress.coverage ||
        fresh.steps.length !== progress.steps.length || fresh.steps.some((step, index) => {
          const old = progress.steps[index];
          return step.targetIndex !== old.targetIndex || step.stepIndex !== old.stepIndex ||
            step.op !== old.op || step.row?.id !== old.row?.id || step.skipped !== old.skipped;
        })) throw new TopicFlagWriteRejected("conflict", "task-progress-changed");
    // The page is a fresh observation of existing receipts, not a new
    // GitHub receipt. Recheck the observation's own grant/expiry as well.
    if (!await storage(store => store.readTaskObservation(observationId, current)))
      return reply(observationId, "unavailable", "task-observation-unavailable", statusOnly, undefined, "read_task_status");
    const freshByCoordinate = new Map(fresh.steps.map(step => [step.targetIndex + ":" + step.stepIndex, step] as const));
    for (const [index, step] of page.steps.entries()) {
      const state = observations[index];
      // A rebound grant is entitled only to freshly verified receipts.
      // Advance over unavailable rows without exposing their coordinates or op.
      if (!state.receipt && step.row && (step.row.grantId !== current.id ||
          step.row.ownerId !== current.userId || step.row.sessionId !== current.sessionId)) continue;
      const currentStep = freshByCoordinate.get(step.targetIndex + ":" + step.stepIndex);
      const plannedTarget = currentStep?.plannedTarget;
      let group = targets.at(-1);
      if (!group || group.targetIndex !== step.targetIndex) {
        group = { targetIndex: step.targetIndex, steps: [] };
        targets.push(group);
      }
      group.steps.push({ stepIndex: step.stepIndex, op: step.op, status: state.status, code: state.code,
        ...(state.receipt ? { requestId: state.receipt.requestId, commandId: state.receipt.commandId,
          ...(state.status === "committed" ? { target: state.receipt.target, changed: state.receipt.changed }
            : { attemptedTarget: state.receipt.attemptedTarget }) }
          : plannedTarget ? { plannedTarget,
            ...(currentStep?.row?.commandId ? { commandId: currentStep.row.commandId } : {}) } : {}) });
    }
    const value = { requestId: observationId, taskId: progress.taskId, mode: progress.mode, transport,
      ...(progress.coverage === "receipts-only" ? { coverage: progress.coverage } : {}),
      targets: targets.map(group => ({ ...group,
        status: describeTargetProgress(progress.coverage, targetStepCounts.get(group.targetIndex) ?? 0,
          targetObservations.get(group.targetIndex) ?? []),
      })), nextCursor: page.nextCursor };
    const response = Response.json(statusOnly ? { requestId: observationId, status: "read-ok", code: "task-progress",
      transport, taskProgress: value } : value, { headers });
    return phaseFailure ? protocolResponse(response, phaseFailure) : response;
  }

  async function result(request: Request, row: OverviewRequestRow, grant: ForumControlGrant,
    statusOnly: boolean, observationRequestId: string): Promise<Response> {
    if (row.commandId) {
      if (!row.taskId) return reject(503);
      const scope = statusOnly ? forumControlScopes.read : forumControlScopes.write;
      let state = await observeWrite(request, row, grant, scope);
      if (row.grantId === grant.id && row.ownerId === grant.userId && row.sessionId === grant.sessionId &&
          isTopicFlagWriteTool(row.tool) && row.targetIndex !== null && row.stepIndex !== null) {
        state = await withPlannedTarget(request, grant, scope, { tool: row.tool,
          arguments: { taskId: row.taskId, targetIndex: row.targetIndex, stepIndex: row.stepIndex } }, state);
      }
      return writeReply({ id: row.id, taskId: row.taskId, commandId: row.commandId, tool: row.tool },
        state, statusOnly, observationRequestId);
    }
    if (row.expired) return reply(row.id, row.startedAt && !row.finishedAt ? "outcome-unknown" : "stale", "delivery-expired", statusOnly, undefined, row.tool);
    if (isTaskProgressObservation(row)) {
      const input = await storage(store => store.readTaskObservation(row.id, grant));
      if (!input) return reply(row.id, "unavailable", "task-observation-unavailable", statusOnly, undefined, row.tool);
      const progress = await storage(store => store.inspectTaskProgress(String(input.arguments.taskId), grant));
      if (!progress) return reply(row.id, "stale", "task-progress-unavailable", statusOnly, undefined, row.tool);
      return taskProgress(request, progress, grant, input.arguments.cursor, row.id, statusOnly);
    }
    if (!row.finishedAt) return reply(row.id, "pending", pendingRequestCode(row), statusOnly, undefined, row.tool);
    let commentId: string | null;
    try { commentId = await publishReceipt(row, grant); }
    catch (error) {
      if (error instanceof ForumControlDenied) throw error;
      return reply(row.id, "pending", "receipt-unavailable", statusOnly, undefined, row.tool);
    }
    if (!commentId) return reply(row.id, "pending", "receipt-unverified", statusOnly, undefined, row.tool);
    // Re-admit the actual bearer after external IO, not only a captured
    // grant snapshot. The protected read additionally checks the live grant,
    // current permission projection and matching receipt under row locks.
    const tool = row.tool;
    try {
      const current = await admit(request);
      let args: Record<string, unknown> = {};
      let outcome = await storage(store => store.readPublished(row.id, current, row.receiptRef, commentId!,
        async (_grant, _tool, input) => { args = input; return true; }));
      if (outcome?.status === "read-ok") {
        let failure: ReadFailure | null | undefined;
        if (isReadToolName(tool) && requiresReadProjectionRevalidation(tool)) {
          failure = await revalidateReadResult(tool, outcome.result,
            () => tool === "read_admin_overview" ? reader.read(current) : canonical().read(tool, args, current));
        } else if (inspectionOperation(tool) || tool === "prepare_task" || tool === "read_task_status") {
          const plan = createPreflight(canonical(), config.webhookSecret);
          const stored = outcome.result;
          failure = await storage(store => plan.revalidateProjection(tool, args, stored, current, store.readArtifact.bind(store)));
        }
        if (failure)
          return reply(row.id, failure.status, failure.code ?? "overview-" + failure.status, statusOnly, undefined, tool);
        const finalGrant = await admit(request);
        outcome = await storage(store => store.readPublished(row.id, finalGrant, row.receiptRef,
          commentId!, async () => true));
      }
      if (!outcome) {
        const latest = await storage(store => store.inspect(row.id, current));
        if (latest?.expired) return reply(row.id, "stale", "delivery-expired", statusOnly, undefined, tool);
        if (latest && latest.receiptCommentId !== commentId) return reply(row.id, "pending", "receipt-state-changed", statusOnly, undefined, tool);
        // A still-admissible row with unchanged publication but no readable
        // retained payload is unavailable, not evidence of access denial.
        return reply(row.id, latest ? "unavailable" : "denied",
          latest ? "retained-projection-unavailable" : "result-unavailable", statusOnly, undefined, tool);
      }
      return reply(row.id, outcome.status, outcome.code ?? (outcome.status === "read-ok" ? "overview" : "overview-" + outcome.status),
        statusOnly, outcome, tool);
    } catch (error) {
      if (error instanceof ForumControlDenied) throw error;
      // A finished read with a verified receipt is known to exist, but
      // current admission or payload release could not be established.
      const failure = classifyReadFailure(error);
      return reply(row.id, "unavailable", failure.code === "unexpected-read-failure" ?
        failure.code : "result-revalidation-unavailable", statusOnly, undefined, tool);
    }
  }

  async function handle(request: Request, defer: Defer | undefined, url: URL, bind: (row: OverviewRequestRow) => void): Promise<Response> {
    // Shared durable account ceiling also bounds status/recovery polling and
    // invalid callbacks before introspection, GitHub or canonical readers.
    if (requestLimit === 0) return reject(429);
    try { if (!await withDb(db => debitControlBudget(db, "request", requestLimit))) return reject(429); }
    catch { return reject(503); }
    if (url.pathname === root + "actions") {
      if (!isJsonPost(request) || !verifyRunner || !await verifyRunner(request)) return reject(403);
      try {
        const body = decodeTransportJson(await readBoundedBody(request, 4096));
        if (!exactKeys(body, ["commentId", "envelope"]) || typeof body.commentId !== "string" ||
            !/^[1-9][0-9]{0,19}$/.test(body.commentId) || !exactKeys(body.envelope, ["version", "kind", "requestId", "ref"]) ||
            body.envelope.version !== 1 || body.envelope.kind !== "request" || !isTransportUuid(body.envelope.requestId) ||
            !isTransportUuid(body.envelope.ref)) return reject(400);
        const message: InboxEnvelope & { kind: "request" } = { version: 1, kind: "request", requestId: body.envelope.requestId, ref: body.envelope.ref };
        if (!await config.github.verify(body.commentId, message)) return reject(403);
        const accepted = await storage(store => store.acceptRecovery({ deliveryId: crypto.randomUUID(), commentId: body.commentId as string, envelope: message }));
        if (!accepted) return reject(404);
        bind(accepted);
        const task = executeObserved(accepted, "actions");
        if (defer) defer(task); else await task;
        return reject(202);
      } catch (error) { return reject(error instanceof ForumControlDenied ? 403 : 503); }
    }
    if (url.pathname === root + "webhook") {
      const verified = await verifyRequestWebhook(request, config.inbox, config.webhookSecret);
      if (!verified) return reject(403);
      try {
        const accepted = await storage(store => store.accept(verified));
        if (!accepted) return reject(404);
        // 202 is not a claim of execution. The acceptance transaction has
        // committed first; a duplicate may wake only a still-unstarted row.
        bind(accepted);
        const task = executeObserved(accepted, "webhook");
        if (defer) defer(task); else await task;
        return reject(202);
      } catch (error) { return reject(error instanceof ForumControlDenied ? 403 : 503); }
    }
    if (url.pathname === root + "recover") {
      if (!recovery || !isJsonPost(request)) return reject(415);
      if (request.headers.has("Origin") && request.headers.get("Origin") !== config.origin) return reject(403);
      try {
        const body = decodeTransportJson(await readBoundedBody(request, 4096));
        if (!exactKeys(body, ["requestId"]) || !isTransportUuid(body.requestId)) return reject(400);
        let grant = await admit(request);
        const row = await storage(store => store.inspect(body.requestId as string, grant));
        if (!row || isTaskProgressObservation(row) || row.replayOf || row.expired || row.startedAt || row.finishedAt) return reject(409);
        // Recovery must not upgrade a read-only token into a write dispatch.
        if (row.commandId) grant = await admit(request, forumControlScopes.write);
        bind(row);
        const message = envelope(row, "request");
        const commentId = await config.github.find(message, row.createdAt);
        if (!commentId || !await config.github.verify(commentId, message)) return reject(409);
        const reserved = await storage(store => store.reserveRecovery(row.id, grant, commentId, recovery.limitPerDay));
        if (!reserved) return reject(409);
        // A failed/lost dispatch ACK is terminal for this reservation. Status
        // may observe the original request; it never schedules another job.
        try { await config.github.dispatchRecovery!(commentId); }
        catch { return reject(503); }
        return reject(202);
      } catch (error) { return reject(error instanceof ForumControlDenied ? 401 : 503); }
    }
    if (!isJsonPost(request)) return reject(415);
    const origin = request.headers.get("Origin");
    if (origin !== null && origin !== config.origin) return reject(403);
    const statusOnly = url.pathname === root + "status";
    let requestId: string | undefined;
    let requestedTool: string | undefined;
    let requestedWrite: TopicFlagWriteRequest | undefined;
    let registeredWrite: { id: string; taskId: string; commandId: string; tool: string } | undefined;
    let durableStateMayExist = false;
    let grant: ForumControlGrant | undefined;
    try {
      if (url.pathname === root + "request") {
        const input = decodeTransportJson(await readBoundedBody(request, forumControlRequestByteLimit));
        if (isTopicFlagWriteRequest(input)) requestedWrite = input;
        else if (!isReadTransportRequest(input)) throw new InvalidTransportInput();
        const currentGrant = requestedWrite ? await admit(request, forumControlScopes.write) : await admit(request);
        grant = currentGrant;
        if (!isTopicFlagWriteRequest(input) && !isReadTransportRequest(input)) throw new InvalidTransportInput();
        requestedTool = input.tool;
        requestId = input.requestId;
        durableStateMayExist = true;
        const row = isTopicFlagWriteRequest(input)
          ? await storage(store => store.registerWrite(input, currentGrant))
          : await storage(store => store.register(input, currentGrant));
        bind(row);
        requestId = row.id;
        if (row.commandId) {
          if (!row.taskId) throw new Error("Invalid canonical task identity");
          registeredWrite = { id: row.id, taskId: row.taskId, commandId: row.commandId, tool: row.tool };
        }
        await publishRequest(request, row, currentGrant, row.id === input.requestId);
      } else {
        grant = await admit(request);
        const body = decodeTransportJson(await readBoundedBody(request, 4096));
        if (!exactKeys(body, ["requestId"]) || !isTransportUuid(body.requestId)) throw new InvalidTransportInput();
        requestId = body.requestId;
        durableStateMayExist = true;
      }
      const currentGrant = grant;
      if (!currentGrant) return reject(503);
      const inspected = await storage(store => store.inspectForReply(requestId!, currentGrant, statusOnly,
        requestedWrite ? forumControlScopes.write : forumControlScopes.read));
      if (inspected?.kind === "receipt-expired")
        return writeReply(inspected.identity, { status: "stale", code: "receipt-expired" }, statusOnly, requestId);
      if (inspected?.kind === "request") {
        const { row } = inspected;
        bind(row);
        requestedTool = row.tool;
        return await result(request, row, currentGrant, statusOnly, requestId ?? row.id);
      }
      if (registeredWrite && requestedWrite) return writeReply(registeredWrite,
        await withPlannedTarget(request, currentGrant, forumControlScopes.write, requestedWrite,
          { status: "outcome-unknown", code: "result-unavailable" }), false);
      return reject(404);
    } catch (error) {
      if (error instanceof InvalidTransportInput) return reject(400);
      if (error instanceof ForumControlDenied && !registeredWrite) return reject(401);
      if (requestedWrite && requestId) {
        let observation: WriteObservation = error instanceof RequestIdConflict
          ? { status: "conflict", code: "request-id-conflict" }
          : error instanceof TopicFlagWriteRejected ? { status: error.status, code: error.code }
          : error instanceof ForumControlDenied ? { status: "outcome-unknown", code: "result-unavailable" }
          : { status: durableStateMayExist ? "outcome-unknown" : "unavailable", code: "transport-unavailable" };
        if (grant && !(error instanceof RequestIdConflict) && !(error instanceof ForumControlDenied)) {
          observation = await withPlannedTarget(request, grant, forumControlScopes.write, requestedWrite, observation);
        }
        return writeReply(registeredWrite ?? { id: requestId, taskId: requestedWrite.arguments.taskId,
          tool: requestedWrite.tool }, observation, false);
      }
      if (error instanceof TopicFlagWriteRejected && requestId && requestedTool === "read_task_status")
        return reply(requestId, "conflict", error.code, statusOnly, undefined, requestedTool);
      if (error instanceof RequestIdConflict && requestId) return reply(requestId, "conflict", "request-id-conflict", statusOnly, undefined, requestedTool);
      return requestId ? reply(requestId, durableStateMayExist ? "outcome-unknown" : "unavailable", "transport-unavailable", statusOnly, undefined, requestedTool) : reject(503);
    }
  }

  return async (request, defer) => {
    const url = new URL(request.url);
    if (url.origin !== config.origin || url.search || request.method !== "POST") return reject(404);
    const routes: TransportPhase[] = ["request", "status", "webhook"];
    if (recovery) routes.push("recover", "actions");
    const phase = routes.find(route => url.pathname === root + route);
    if (!phase) return reject(404);
    const started = performance.now();
    let receiptRef: string | undefined;
    const record = async (code: TransportFailure) => {
      const event = diagnostics(phase, code, started, receiptRef);
      if (!defer) { await event; return; }
      try { defer(event); } catch { /* diagnostic scheduling is best-effort */ }
    };
    try {
      const response = await handle(request, defer, url, row => { receiptRef = row.receiptRef; });
      const failure = protocolFailures.get(response) ?? transportHttpFailure(response.status);
      if (failure) await record(failure);
      return response;
    } catch (error) {
      await record("dependency-unavailable");
      throw error;
    }
  };
}
