import type { PermissionKey } from "../authorization/catalog";
import { ForumStateConflictError, type HelpSolutionModerationStatus } from "../../db/forum-repository";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { normalizeUserMeasureExpiry } from "../../db/user-measures";
import { HELP_SOLUTION_OUTDATED_REASON_MAX_LENGTH, normalizeCorrectedSourceLocale, validateVisibilityCommand, normalizeHelpModerationReason } from "../../db/forum-service";
import { validateStructureName } from "../../db/forum-structure";
import { complaintId, complaintText } from "../../db/complaints-domain";
import { sha256Text } from "../localization/fingerprint";
import { canonicalJson, inspectionOperation, isRecord, isTransportUuid, type ReadTransportRequest } from "./transport-wire.server";
import { isValidInspectionInput } from "./inspection-tool-contract";
import { writeToolDescriptor, type WriteToolName } from "./write-tool-contract";
import { classifyReadFailure, ReadRejected, type createCanonicalReads } from "./canonical-reads.server";
import type { OverviewOutcome, PostgresOverviewRequests } from "./request-store.server";
import { scopedReadCursor } from "./read-cursor.server";
import type { ForumControlGrant } from "./delegation-admission.server";
import { readPreparedTask, type TaskSnapshot as Snapshot, type PreparedStep as Step, type PreparedTarget as Target, type PreparedManifest as Manifest } from "./prepared-task.server";

type Args = Record<string, unknown>;
type GetArtifact = PostgresOverviewRequests["readArtifact"];
const pages = { reports: 0, notes: 0, evidence: 0, context: 0 };
const stale = (code: string) => new ReadRejected("stale", code);
const denied = (code: string) => new ReadRejected("denied", code);
const conflict = (code: string) => new ReadRejected("conflict", code);
const requireTarget = <T>(value: T | undefined | null): T => {
  if (value == null) throw denied("target-unavailable");
  return value;
};

const permissions = {
  pin_topic: "forum.topic.pin", unpin_topic: "forum.topic.pin",
  close_topic: "forum.topic.close", reopen_topic: "forum.topic.close",
  set_topic_solved: "forum.solution.manageAny", set_best_answer: "forum.solution.manageAny",
  correct_topic_title_locale: "forum.sourceLocale.correctAny", correct_post_locale: "forum.sourceLocale.correctAny",
  hide_topic: "forum.content.visibility.manage", restore_topic: "forum.content.visibility.manage",
  hide_post: "forum.content.visibility.manage", restore_post: "forum.content.visibility.manage",
  set_help_solution_moderation: "forum.solution.manageAny", confirm_help_duplicate: "forum.helpDuplicate.manage",
  remove_help_duplicate: "forum.helpDuplicate.manage", resolve_help_signal: null,
  resolve_help_duplicate_appeal: "forum.helpDuplicate.manage",
  create_category: "forum.structure.manage", rename_category: "forum.structure.manage", reorder_category: "forum.structure.manage",
  create_section: "forum.structure.manage", rename_section: "forum.structure.manage", reorder_section: "forum.structure.manage",
  reparent_section: "forum.structure.manage", move_topic: "forum.topic.move",
  create_custom_role: "access.authorization.manage", rename_custom_role: "access.authorization.manage",
  delete_custom_role: "access.authorization.manage", replace_role_grants: "access.authorization.manage",
  assign_user_role: "access.authorization.manage", set_user_permission_override: "access.authorization.manage",
  create_measure: "admin.users.blocks.manage", change_measure: "admin.users.blocks.manage",
  lift_measure: "admin.users.blocks.manage", resolve_measure_appeal: "admin.users.blocks.manage",
  deactivate_account: null, set_google_registration: null, set_email_registration: null,
  set_complaint_priority_override: null, append_complaint_note: null, decide_complaint: null,
  resolve_complaint_appeal: null, set_complaint_priority_weights: null,
} satisfies Record<WriteToolName, PermissionKey | null>;

function capture(kind: string, id: string, values: Record<string, string | number | boolean | null | undefined>,
  consequences: string[] = [], dependencies: string[] = []): Snapshot {
  return { target: { kind, id }, preconditions: Object.entries(values).flatMap(([name, value]) =>
    value === undefined ? [] : [{ name, value }]), consequences, dependencies };
}
function publicStep({ inspectionId, op, args, summary, observedAt, target, preconditions, consequences, after }: Step) {
  return { inspectionId, op, args, summary, observedAt, target, preconditions, consequences,
    ...(after?.length ? { after } : {}) };
}
export function createPreflight(reads: ReturnType<typeof createCanonicalReads>, cursorSecret: string) {
  async function ability(grant: ForumControlGrant, permission: PermissionKey) {
    if (!await reads.authorization.forUser(grant.userId).has(permission)) throw denied("current-permission-denied");
  }
  async function inspect(op: WriteToolName, args: Args, grant: ForumControlGrant): Promise<Snapshot> {
    const actor = grant.userId;
    const permission = permissions[op];
    if (permission) await ability(grant, permission);
    for (const key of ["name", "displayName", "reason", "body", "reasoning", "explanation"]) {
      if (typeof args[key] === "string" && !args[key].trim()) throw conflict("required-text-empty");
    }
    if (op === "correct_topic_title_locale" || op === "correct_post_locale") {
      try { normalizeCorrectedSourceLocale(String(args.sourceLocale)); }
      catch { throw conflict("invalid-source-locale"); }
    }
    if (args.expiresAt !== undefined) {
      const expiry = normalizeUserMeasureExpiry(args.expiresAt);
      if (expiry && Date.parse(expiry) <= Date.now()) throw conflict("invalid-measure-expiry");
    }
    if (typeof args.outdatedReason === "string" && args.outdatedReason.normalize("NFKC").trim().replace(/\s+/gu, " ").length >
        HELP_SOLUTION_OUTDATED_REASON_MAX_LENGTH) throw conflict("invalid-outdated-reason");
    const topicId = String(args.topicId ?? "");
    const categoryId = String(args.categoryId ?? "");
    const sectionId = String(args.sectionId ?? "");
    const userId = String(args.userId ?? "");
    const roleId = String(args.roleId ?? "");
    const targetMeasure = String(args.measureId ?? "");
    const postId = String(args.postId ?? "");
    switch (op) {
      case "hide_topic": case "restore_topic": case "hide_post": case "restore_post": {
        const post = op.endsWith("_post");
        const { item, state } = requireTarget(await reads.hidden.prepareVisibility(actor, post ? { kind: "post", topicId, postId } : { kind: "topic", topicId }));
        if (state.targetVisibilityVersion !== item.visibilityVersion || state.targetRevisionId !== item.currentRevisionId ||
            state.targetHidden !== item.isHidden || (item.kind === "post" && state.topicHidden !== item.topicHidden))
          throw stale("visibility-inspection-changed");
        try {
          const reason = validateVisibilityCommand({ topicId, actorId: actor, hidden: op.startsWith("hide"),
            expectedVisibilityVersion: state.targetVisibilityVersion, expectedRevisionId: state.targetRevisionId,
            reason: String(args.reason), ...(post ? { postId } : {}) });
          if (!reason) throw new Error("Missing reason");
        } catch { throw conflict("invalid-visibility-reason"); }
        return capture(post ? "post" : "topic", item.id, { ...state }, [
          op.startsWith("restore") ? (post ? "Restores the post's own visibility; a hidden enclosing topic remains inaccessible." :
            "Restores the topic's public visibility; individually hidden posts remain hidden.") : "Removes access through public forum surfaces.",
          "The supplied reason accompanies the canonical neutral History event if the state changes.",
        ], ["topic:" + topicId]);
      }
      case "pin_topic": case "unpin_topic": case "close_topic": case "reopen_topic": {
        const state = requireTarget(await reads.forum.readTopicFlagPreparation(topicId));
        return capture("topic", topicId, { ...state },
          op === "close_topic" ? ["New replies will be blocked. Existing content stays visible."] : [], ["topic:" + topicId]);
      }
      case "set_topic_solved": case "set_best_answer": {
        const snapshot = await reads.forum.readTopicSolutionPreparation(topicId, op === "set_best_answer" ? postId : null)
          .catch(error => {
            if (error instanceof ForumStateConflictError) throw conflict("help-signal-set-too-large");
            throw error;
          });
        const state = requireTarget(snapshot);
        if (op === "set_topic_solved" && state.isSolved) throw conflict("topic-already-solved");
        const consequences = [];
        if (state.affectedSignalIds !== "[]") consequences.push("The listed pending Help signals will become superseded.");
        if (op === "set_best_answer" && state.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID &&
            state.bestAnswerPostId && state.bestAnswerPostId !== postId)
          consequences.push("The previous best answer becomes outdated; the selected answer's moderation is cleared.");
        return capture("topic", topicId, { ...state }, consequences, ["topic:" + topicId]);
      }
      case "correct_topic_title_locale": case "correct_post_locale": {
        const state = requireTarget(await reads.forum.readSourceLocalePreparation(topicId, op === "correct_post_locale" ? postId : null));
        return capture(state.postId === null ? "topic" : "post", state.postId ?? topicId, { ...state },
          ["Corrects source-language metadata only; a changed locale creates a new revision and earlier translations remain historical."], ["topic:" + topicId]);
      }
      case "set_help_solution_moderation": {
        const status = args.status as HelpSolutionModerationStatus | null;
        try { normalizeHelpModerationReason(status, args.outdatedReason as string | null); }
        catch { throw conflict("invalid-outdated-reason"); }
        const state = requireTarget(await reads.forum.readHelpModerationPreparation(topicId, status).catch(error => {
          if (error instanceof ForumStateConflictError) throw conflict("help-signal-set-too-large");
          throw error;
        }));
        return capture("topic", topicId, { ...state }, [
          "Changes moderation only for the prepared selected answer.",
          ...(state.affectedSignalIds !== "[]" ? ["The listed pending Help signals will become terminal superseded; unchanged moderation itself does not emit a new History event."] : []),
        ], ["topic:" + topicId]);
      }
      case "confirm_help_duplicate": case "remove_help_duplicate":
      case "resolve_help_signal": case "resolve_help_duplicate_appeal": {
        const topic = requireTarget(await reads.forum.readTopicPage(topicId));
        const post = postId ? topic.posts.find(value => value.id === postId) : undefined;
        if (postId && (!post || post.kind === "hidden")) throw denied("target-not-visible");
        const help = op.includes("help_");
        if (help && topic.sectionId !== HELP_SOLUTIONS_SERVICE_SECTION_ID) throw denied("not-a-help-topic");
        const answer = topic.posts.find(item => item.id === topic.bestAnswerPostId && item.kind !== "hidden");
        let pendingAppeal: string | undefined;
        let signalStatus: string | undefined;
        let signalKind: string | undefined;
        let signalTargetPostId: string | null | undefined;
        let signalOriginal: string | null | undefined;
        let originalRevision: string | undefined;
        if (op === "resolve_help_signal") {
          const signal = requireTarget(await reads.forum.readHelpSignal(String(args.signalId)));
          if (signal.topicId !== topicId || signal.status !== "pending") throw stale("help-signal-not-pending");
          await ability(grant, signal.kind === "duplicate" ? "forum.helpDuplicate.manage" :
            signal.kind === "needs-details" ? "forum.helpNeedsDetails.manage" : "forum.solution.manageAny");
          signalStatus = signal.status;
          signalKind = signal.kind;
          signalTargetPostId = signal.targetPostId;
          signalOriginal = signal.proposedOriginalTopicId;
        }
        if (op === "confirm_help_duplicate") {
          const original = requireTarget(await reads.forum.readTopicPage(String(args.originalTopicId)));
          if (original.id === topic.id || original.sectionId !== HELP_SOLUTIONS_SERVICE_SECTION_ID || original.duplicateOf || topic.isSolved || topic.bestAnswerPostId || topic.duplicateOf)
            throw denied("invalid-help-original");
          originalRevision = original.title.id;
        }
        if (op === "remove_help_duplicate" || op === "resolve_help_duplicate_appeal") {
          if (!topic.duplicateRelationshipId) throw stale("duplicate-relationship-unavailable");
          pendingAppeal = (await reads.forum.readPendingHelpDuplicateAppeal(topicId))?.id;
          if (op === "resolve_help_duplicate_appeal" && args.appealId !== pendingAppeal) throw stale("appeal-not-pending");
        }
        let affectedSignalIds: string[] = [];
        const original = op === "confirm_help_duplicate" ? String(args.originalTopicId) :
          op === "resolve_help_signal" && args.resolution === "accepted" && signalKind === "duplicate" ? signalOriginal ?? undefined : undefined;
        if (original && op === "resolve_help_signal") originalRevision = (await reads.forum.readTopicPage(original))?.title.id;
        if (topic.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID &&
            (original || op === "resolve_help_signal")) {
          const pending = await reads.forum.readHelpPreparation(topicId, original);
          if (pending.signals.length > 100) throw conflict("help-signal-set-too-large");
          if (op === "confirm_help_duplicate" && pending.hasActiveChildren) throw denied("canonical-help-root");
          affectedSignalIds = pending.signals.filter(item => {
            if (original) return item.kind === "duplicate";
            if (op === "resolve_help_signal") return item.id === args.signalId || (args.resolution === "accepted" &&
              (signalKind === "needs-details" ? item.kind === signalKind :
                item.targetPostId === signalTargetPostId && (item.kind === "needs-review" || item.kind === "solution-outdated")));
            return args.status !== null && item.targetPostId === topic.bestAnswerPostId &&
              (item.kind === "needs-review" || (args.status === "outdated" && item.kind === "solution-outdated"));
          }).map(item => item.id);
        }
        const target = { kind: "topic", id: topicId };
        const consequences = [];
        if (affectedSignalIds.length && op !== "resolve_help_signal")
          consequences.push("The canonical operation can supersede the listed pending Help signals.");
        if (pendingAppeal && op === "remove_help_duplicate") consequences.push("Removing this relationship will resolve pending appeal " + pendingAppeal + ".");
        if (op === "resolve_help_signal" || op === "resolve_help_duplicate_appeal") consequences.push("This records a terminal Help review outcome.");
        return capture(target.kind, target.id, { topicId, titleRevisionId: topic.title.id, closureVersion: topic.closureVersion,
          visibilityVersion: topic.visibilityVersion, isClosed: topic.isClosed, isPinned: topic.isPinned, isSolved: topic.isSolved,
          needsDetails: topic.needsDetails,
          sectionId: topic.sectionId, bestAnswerPostId: topic.bestAnswerPostId,
          bestAnswerModeration: answer && answer.kind !== "hidden" ? answer.solutionModerationStatus : undefined,
          postRevisionId: post && post.kind !== "hidden" ? post.body.id : undefined,
          postVisibilityVersion: post && post.kind !== "hidden" ? post.visibilityVersion : undefined,
          duplicateRelationshipId: topic.duplicateRelationshipId, pendingAppealId: pendingAppeal ?? null,
          signalStatus, signalKind, signalTargetPostId, signalOriginal, originalRevision,
          affectedSignalIds: affectedSignalIds.length ? JSON.stringify(affectedSignalIds) : null,
        }, consequences, [...new Set(["topic:" + topicId, ...(original ? ["topic:" + original] : [])])]);
      }
      case "move_topic": {
        const current = requireTarget(await reads.structure.readMoveContext(actor, topicId));
        const section = requireTarget(await reads.admin.readSection(String(args.targetSectionId)));
        if (section.service || section.structureVersion !== current.structureVersion) throw stale("destination-unavailable");
        return capture("topic", topicId, { oldSectionId: current.currentSection.id, targetSectionId: section.id,
          structureVersion: current.structureVersion, locationVersion: current.locationVersion, isHidden: current.isHidden },
        [], ["topic:" + topicId, "forum-structure"]);
      }
      case "create_category": case "rename_category": case "reorder_category": case "create_section":
      case "rename_section": case "reorder_section": case "reparent_section": {
        if (args.name !== undefined) validateStructureName(args.name);
        const targetCategory = String(args.targetCategoryId ?? categoryId);
        const category = targetCategory ? requireTarget(await reads.admin.readCategory(targetCategory, { search: "" })) : null;
        const section = sectionId ? requireTarget(await reads.admin.readSection(sectionId)) : null;
        if (category?.category.reserved || section?.service || targetCategory === HELP_SOLUTIONS_CATEGORY_ID)
          throw denied("reserved-forum-structure");
        if (category && section && category.structureVersion !== section.structureVersion) throw stale("structure-version-changed");
        const version = category?.structureVersion ?? section?.structureVersion ??
          (await reads.admin.listCategories({ search: "" })).structureVersion;
        return capture(op.endsWith("category") ? "category" : "section", sectionId || targetCategory || "ordinary-categories",
          { structureVersion: version, parentCategoryId: section?.category.id, targetCategoryId: targetCategory || undefined,
            name: section?.name ?? category?.category.name },
          op.startsWith("create_") ? ["The created resource has no supported delete operation."] :
            op === "reparent_section" ? ["Moves the section and the topics belonging to it."] : [], ["forum-structure"]);
      }
      case "create_custom_role": case "rename_custom_role": case "delete_custom_role":
      case "replace_role_grants": case "assign_user_role": case "set_user_permission_override": {
        const authzPosition = await reads.adminHistory.authorizationPosition();
        const all = await reads.authorization.readManagementState();
        if (authzPosition !== await reads.adminHistory.authorizationPosition()) throw stale("authorization-changed");
        const role = roleId ? requireTarget(all.roles.find(item => item.id === roleId)) : undefined;
        if ((op === "rename_custom_role" || op === "delete_custom_role") && role?.isSystem) throw denied("system-role");
        if (op === "create_custom_role" && all.roles.some(item => item.slug === args.slug)) throw conflict("role-slug-in-use");
        if (op === "delete_custom_role" && all.users.some(item => item.role.id === roleId)) throw denied("role-in-use");
        const user = userId ? requireTarget(all.users.find(item => item.id === userId)) : undefined;
        const current = { role: role ?? null, user: user?.authorization ?? null,
          assignments: role ? all.users.filter(item => item.role.id === roleId).map(item => item.id).sort() : [],
          exists: op === "create_custom_role" ? all.roles.some(item => item.slug === args.slug) : undefined };
        if (current.exists === undefined) delete current.exists;
        return capture(userId ? "user" : "role", userId || roleId || String(args.slug), {
          authorizationPosition: authzPosition, stateDigest: await sha256Text(canonicalJson(current)), currentRoleId: user?.role.id,
          roleSlug: role?.slug, roleDisplayName: role?.displayName,
          currentGrants: role ? JSON.stringify(role.grants) : undefined,
          currentOverride: user && typeof args.permission === "string" ? user.authorization.overrides[args.permission as PermissionKey] ?? null : undefined,
          assignments: current.assignments.length,
        }, ["Changes the forum authorization configuration."], ["authorization"]);
      }
      case "create_measure": {
        if (actor === userId) throw denied("owner-cannot-be-measure-target");
        const target = requireTarget(await reads.measures.adminTarget(actor, userId));
        return capture("user", userId, { userName: target.name,
          stateDigest: await sha256Text(canonicalJson(target.measures)) },
        ["Applies the selected restrictions to the target user."], ["account:" + userId]);
      }
      case "change_measure": case "lift_measure": case "resolve_measure_appeal": {
        const item = requireTarget(await reads.measures.adminDetail(actor, targetMeasure));
        const pending = item.appeals.find(value => value.status === "pending");
        if (!item.canMutate) throw denied("measure-authority-floor");
        if (item.status !== "active") throw stale("measure-not-active");
        if (op === "resolve_measure_appeal" && pending?.id !== args.appealId) throw stale("measure-appeal-not-pending");
        return capture("measure", targetMeasure, { version: item.version, expiresAt: item.expiresAt,
          pendingAppealId: pending?.id ?? null, restrictions: JSON.stringify(item.restrictions) },
        [op === "lift_measure" ? "Lifts current restrictions and may close the pending appeal." :
          "Changes the restrictions or records the exact appeal outcome."], ["measure:" + targetMeasure, "account:" + item.targetUserId]);
      }
      case "deactivate_account": {
        if (actor === userId) throw denied("owner-cannot-deactivate-self");
        const target = requireTarget(await reads.profile.readTarget({ targetId: userId, viewerUserId: actor, currentSessionId: grant.sessionId }));
        if (target.lifecycle.status !== "active") throw stale("target-account-not-active");
        return capture("user", userId, { accountState: target.lifecycle.status, updatedAt: target.updatedAt },
          ["Disables the account; existing posts follow current account lifecycle rules."], ["account:" + userId]);
      }
      case "set_google_registration": case "set_email_registration": {
        const value = await reads.registrations.read();
        return capture("registration-settings", "registration-settings", { version: value.version,
          googleRegistrationEnabled: value.googleRegistrationEnabled, emailRegistrationEnabled: value.emailRegistrationEnabled },
        ["Changes eligibility for new registrations and leaves the other registration method as observed."], ["registration-settings"]);
      }
      case "set_complaint_priority_override": case "append_complaint_note": case "decide_complaint": {
        const id = complaintId(args.caseId);
        if (op === "append_complaint_note") complaintText(args.body, 10000);
        if (op === "decide_complaint") complaintText(args.reasoning, 10000);
        const value = op === "set_complaint_priority_override"
          ? await reads.queue.readTriage(actor, id) : await reads.review.read(actor, id, pages);
        if (value.state !== "open") throw stale("case-no-longer-open");
        return capture("complaint-case", id, { version: value.version, state: value.state, priorityOverride: value.priorityOverride },
          op === "append_complaint_note" ? ["Adds an immutable private moderator note."] :
            op === "decide_complaint" ? ["Records the initial decision and changes the Case from open to resolved."] : [], ["case:" + id]);
      }
      case "resolve_complaint_appeal": {
        const id = complaintId(args.caseId);
        complaintText(args.reasoning, 10000);
        const record = await reads.appeal.review(actor, id, complaintId(args.appealId), pages);
        if (record.appeal.status !== "pending") throw stale("complaint-appeal-not-pending");
        return capture("complaint-appeal", record.appeal.id, { caseId: id, version: record.caseReview.version,
          status: record.appeal.status, decisionId: record.appeal.decisionId, initialOutcome: record.appeal.initialOutcome,
          effectiveOutcome: record.appeal.effectiveOutcome },
        ["Records a final outcome for this appeal and can change the effective complaint outcome."], ["case:" + id]);
      }
      case "set_complaint_priority_weights": {
        const value = await reads.queue.readPrioritySettings(actor);
        return capture("complaint-priority-settings", "global", { version: value.version, weights: canonicalJson(value.weights) },
          ["Changes default priorities across complaint triage."], ["complaint-priority-settings"]);
      }
    }
  }

  async function page(manifest: Manifest, offset: number, grant: ForumControlGrant) {
    const selected: Target[] = [];
    let bytes = 0;
    for (const target of manifest.targets.slice(offset)) {
      const size = new TextEncoder().encode(JSON.stringify(target)).byteLength;
      if (size > 52000) throw conflict("target-preparation-too-large");
      if (bytes + size > 52000 || selected.length >= 20) break;
      selected.push(target);
      bytes += size;
    }
    const next = offset + selected.length;
    return { taskId: manifest.taskId, digest: manifest.digest, mode: manifest.mode,
      totalTargets: manifest.targets.length, targets: selected.map(target => ({
        targetIndex: target.targetIndex, steps: target.steps.map(publicStep),
      })), nextCursor: next === manifest.targets.length ? null : await (await scopedReadCursor(cursorSecret, [grant.id, manifest.taskId, manifest.digest])).encode(next) };
  }

  return async (request: ReadTransportRequest, grant: ForumControlGrant, get: GetArtifact): Promise<OverviewOutcome> => {
    try {
      const op = inspectionOperation(request.tool);
      if (op) {
        const snapshot = await inspect(op, request.arguments, grant);
        const inspectionId = crypto.randomUUID();
        const step = { ...snapshot, inspectionId, op, args: request.arguments, observedAt: new Date().toISOString(),
          summary: writeToolDescriptor(op).description.split(" Call only")[0] } satisfies Step;
        const projection = publicStep(step);
        return { status: "read-ok", code: "inspection", result: projection,
          artifact: { id: inspectionId, data: step as unknown as Record<string, unknown> } };
      }
      if (request.tool === "read_task_status") {
        const taskId = String(request.arguments.taskId);
        const row = await get(taskId, grant);
        if (!row || row.tool !== "prepare_task") throw denied("task-unavailable");
        const manifest = await readPreparedTask(row.artifact, grant.id, taskId);
        if (!manifest) throw conflict("invalid-task-manifest");
        let offset = 0;
        if (request.arguments.cursor !== undefined) {
          let parsed: unknown;
          try { parsed = await (await scopedReadCursor(cursorSecret, [grant.id, manifest.taskId, manifest.digest])).decode(request.arguments.cursor); }
          catch { throw conflict("invalid-task-cursor"); }
          if (typeof parsed !== "number" || !Number.isSafeInteger(parsed) || parsed < 1 || parsed >= manifest.targets.length)
            throw conflict("invalid-task-cursor");
          offset = parsed;
        }
        const projection = await page(manifest, offset, grant);
        return { status: "read-ok", code: "prepared", result: projection };
      }
      if (request.tool !== "prepare_task") throw denied("unsupported-planning-tool");
      const groups = request.arguments.targets as { steps: string[] }[];
      const mode = request.arguments.mode as Manifest["mode"];
      const targets: Target[] = [];
      const priorGroupResources = new Set<string>();
      const priorSteps = new Set<string>();
      for (const [targetIndex, group] of groups.entries()) {
        const steps: Step[] = [];
        const currentGroupResources = new Set<string>();
        for (const id of group.steps) {
          if (!isTransportUuid(id)) throw denied("inspection-unavailable");
          const row = await get(id, grant);
          const operation = row && inspectionOperation(row.tool);
          if (!operation || !row || !isRecord(row.artifact.args) || !isValidInspectionInput(operation, row.artifact.args))
            throw denied("inspection-unavailable");
          const step = row.artifact as unknown as Step;
          const identity = canonicalJson([operation, step.args]);
          if (priorSteps.has(identity)) throw conflict("duplicate-task-step");
          priorSteps.add(identity);
          const current = await inspect(operation, step.args, grant);
          if (canonicalJson(current) !== canonicalJson({
            target: step.target, preconditions: step.preconditions, consequences: step.consequences, dependencies: step.dependencies,
          })) throw stale("inspection-changed");
          for (const key of current.dependencies) {
            if (mode === "bulk" && priorGroupResources.has(key)) throw conflict("dependent-bulk-targets");
            currentGroupResources.add(key);
          }
          const after = steps.flatMap((previous, index) =>
            previous.dependencies.some(key => current.dependencies.includes(key)) ? [index] : []);
          steps.push({ ...step, ...(after.length ? { after } : {}) });
        }
        currentGroupResources.forEach(key => priorGroupResources.add(key));
        targets.push({ targetIndex, steps });
      }
      const taskId = crypto.randomUUID();
      const digest = await sha256Text(canonicalJson({ version: 1, grantId: grant.id, mode, targets }));
      const manifest = { taskId, digest, mode, targets };
      return { status: "read-ok", code: "prepared", result: await page(manifest, 0, grant),
        artifact: { id: taskId, data: manifest as unknown as Record<string, unknown> } };
    } catch (error) { return classifyReadFailure(error); }
  };
}
