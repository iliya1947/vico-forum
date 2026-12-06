import { complaintWriteTools, isComplaintWriteTool, complaintWritePermission } from "../../db/complaint-command";
import { accountWriteTools, isAccountWriteTool, isAuthorizationWrite } from "../../db/account-command";
import type { TopicFlagPreparation, TopicSolutionPreparation, SourceLocalePreparation, VisibilityPreparation, HelpModerationPreparation, HelpSolutionModerationStatus, HelpDuplicatePreparation, HelpDuplicateOperation, HelpSignalPreparation, HelpSignalKind, HelpSignalTerminalOutcome, HelpSignalReviewEffect } from "../../db/forum-repository";
import { isHelpSignalKind, helpSignalReviewPermission } from "../../db/forum-repository";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { structureOperations, isStructureOperation } from "../../db/forum-structure";
import { normalizeHelpModerationReason } from "../../db/forum-service";
import { parseAffectedSignals } from "./help-terminal-preparation";
import { isValidInspectionInput } from "./inspection-tool-contract";
import { exactKeys, isTransportUuid } from "./transport-wire.server";
import type { PreparedManifest } from "./prepared-task.server";
import { parseWriteStepInput, type WriteStepInput } from "./write-tool-contract";

export { parseAffectedSignals } from "./help-terminal-preparation";

export const topicFlagWriteTools = ["pin_topic", "unpin_topic", "close_topic", "reopen_topic", "set_topic_solved", "set_best_answer", "correct_topic_title_locale", "correct_post_locale", "hide_topic", "restore_topic", "hide_post", "restore_post", "set_help_solution_moderation", "confirm_help_duplicate", "remove_help_duplicate", "resolve_help_duplicate_appeal", "resolve_help_signal", ...structureOperations, "move_topic", ...accountWriteTools, ...complaintWriteTools] as const;
export type TopicFlagWriteTool = typeof topicFlagWriteTools[number];
export function isTopicFlagWriteTool(value: unknown): value is TopicFlagWriteTool {
  return topicFlagWriteTools.some(tool => tool === value);
}

export function isPinWriteTool(tool: TopicFlagWriteTool): boolean {
  return tool === "pin_topic" || tool === "unpin_topic";
}

export function isSolutionWriteTool(tool: TopicFlagWriteTool): boolean {
  return tool === "set_topic_solved" || tool === "set_best_answer";
}
export function isLocaleWriteTool(tool: string): boolean {
  return tool === "correct_topic_title_locale" || tool === "correct_post_locale";
}
export function isVisibilityWriteTool(tool: string): boolean {
  return tool === "hide_topic" || tool === "restore_topic" || tool === "hide_post" || tool === "restore_post";
}
export function isPostTargetWrite(tool: string): boolean {
  return tool === "correct_post_locale" || tool === "hide_post" || tool === "restore_post";
}
export function isDuplicateWriteTool(tool: string): tool is HelpDuplicateOperation {
  return tool === "confirm_help_duplicate" || tool === "remove_help_duplicate" || tool === "resolve_help_duplicate_appeal";
}
export function topicWriteTargetKind(tool: string): "topic" | "post" | "help-duplicate-appeal" | "help-signal" | "category" | "section" {
  if (isStructureOperation(tool)) return tool.endsWith("category") ? "category" : "section";
  return tool === "resolve_help_signal" ? "help-signal" : tool === "resolve_help_duplicate_appeal" ? "help-duplicate-appeal" : isPostTargetWrite(tool) ? "post" : "topic";
}
export function topicFlagPermission(tool: TopicFlagWriteTool, kind?: HelpSignalKind): "forum.complaint.review" | "forum.complaint.appeal.review" | "forum.complaint.priority.manage" | "access.authorization.manage" | "admin.users.blocks.manage" | "forum.topic.pin" | "forum.topic.close" | "forum.solution.manageAny" | "forum.sourceLocale.correctAny" | "forum.content.visibility.manage" | "forum.helpDuplicate.manage" | "forum.helpNeedsDetails.manage" | "forum.structure.manage" | "forum.topic.move" {
  if (isComplaintWriteTool(tool)) return complaintWritePermission(tool);
  if (isAccountWriteTool(tool)) return isAuthorizationWrite(tool) || tool === "deactivate_account" || tool === "set_google_registration" || tool === "set_email_registration" ? "access.authorization.manage" : "admin.users.blocks.manage";
  if (tool === "move_topic") return "forum.topic.move";
  if (isStructureOperation(tool)) return "forum.structure.manage";
  if (tool === "resolve_help_signal") {
    if (!isHelpSignalKind(kind)) throw new Error("Missing canonical signal kind");
    return helpSignalReviewPermission(kind);
  }
  return isDuplicateWriteTool(tool) ? "forum.helpDuplicate.manage" : tool === "set_help_solution_moderation" ? "forum.solution.manageAny" : isVisibilityWriteTool(tool) ? "forum.content.visibility.manage" : isLocaleWriteTool(tool) ? "forum.sourceLocale.correctAny" : isSolutionWriteTool(tool) ? "forum.solution.manageAny" : isPinWriteTool(tool) ? "forum.topic.pin" : "forum.topic.close";
}
export type TopicPreparation = TopicFlagPreparation | TopicSolutionPreparation | SourceLocalePreparation | VisibilityPreparation | HelpModerationPreparation | HelpDuplicatePreparation | HelpSignalPreparation;
export function isSignalPreparation(value: TopicPreparation): value is HelpSignalPreparation {
  return "signalId" in value;
}
export function signalDependencies(state: HelpSignalPreparation): string[] {
  return [...new Set(["topic:" + state.topicId, ...(state.signalOriginalId ? ["topic:" + state.signalOriginalId] : []),
    "help-signal:" + state.signalId, ...parseAffectedSignals(state.affectedSignalIds)!.map(id => "help-signal:" + id)])];
}
export function isDuplicatePreparation(value: TopicPreparation): value is HelpDuplicatePreparation {
  return "duplicatePosition" in value;
}
export function preparedTopicHidden(value: TopicPreparation): boolean {
  return (isVisibilityPreparation(value) || isDuplicatePreparation(value)) && value.topicHidden;
}
export function isModerationPreparation(value: TopicPreparation): value is HelpModerationPreparation {
  return "moderationPosition" in value;
}
export function isVisibilityPreparation(value: TopicPreparation): value is VisibilityPreparation {
  return "targetVisibilityVersion" in value;
}
export function isLocalePreparation(value: TopicPreparation): value is SourceLocalePreparation {
  return "revisionId" in value;
}
export function isSolutionPreparation(value: TopicPreparation): value is TopicSolutionPreparation {
  return "candidatePostId" in value;
}

export interface TopicFlagWriteRequest {
  readonly version: 1;
  readonly tool: TopicFlagWriteTool;
  readonly requestId: string;
  readonly arguments: WriteStepInput;
}

export function isTopicFlagWriteRequest(value: unknown): value is TopicFlagWriteRequest {
  if (!exactKeys(value, ["version", "tool", "requestId", "arguments"]) || value.version !== 1 ||
      !isTopicFlagWriteTool(value.tool) || !isTransportUuid(value.requestId)) return false;
  const step = parseWriteStepInput(value.arguments);
  return !!step && step.targetIndex < 100 && step.stepIndex < 100;
}

const flagFields = ["topicId", "titleRevisionId", "sectionId", "visibilityVersion", "locationVersion", "isPinned", "pinPosition", "isClosed", "closureVersion", "isSolved", "bestAnswerPostId", "solutionVersion"] as const;
const solutionFields = ["candidatePostId", "candidateRevisionId", "candidateVisibilityVersion", "candidateModeration",
  "previousAnswerRevisionId", "previousAnswerVisibilityVersion", "previousAnswerModeration",
  "previousAnswerModerationPosition", "affectedSignalIds"] as const;
const nonblank = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const decimal = (value: unknown): value is string => typeof value === "string" &&
  /^(0|[1-9][0-9]{0,18})$/.test(value) && String(BigInt(value)) === value && BigInt(value) <= 9223372036854775807n;

const intVersion = (value: unknown): value is number => typeof value === "number" &&
  Number.isInteger(value) && value >= 0 && value <= 2147483647;
const nullableId = (value: unknown): value is string | null => value === null || nonblank(value);
const nullableVersion = (value: unknown): value is number | null => value === null || intVersion(value);
const moderation = (value: unknown): value is string | null => value === null || value === "needs-review" || value === "outdated";

const localeFields = ["postId", "revisionId", "sourceLocale", "postVisibilityVersion"] as const;
const visibilityFields = ["postId", "topicHidden", "targetHidden", "targetRevisionId", "targetVisibilityVersion"] as const;
const moderationFields = ["answerPostId", "answerRevisionId", "answerVisibilityVersion", "moderationStatus", "moderationReason", "moderationReasonKind", "moderationPosition", "affectedSignalIds"] as const;
const duplicateFields = ["topicHidden", "originalTopicId", "originalTitleRevisionId", "originalVisibilityVersion",
  "originalLocationVersion", "originalDuplicatePosition", "relationshipId", "pendingAppealId", "duplicatePosition", "affectedSignalIds"] as const;
const signalFields = ["signalId", "signalKind", "signalPostId", "signalPostRevisionId", "signalPostVisibilityVersion",
  "signalOriginalId", "signalOriginalTitleRevisionId", "signalOriginalVisibilityVersion", "signalOriginalLocationVersion",
  "signalOriginalDuplicatePosition", "signalDuplicatePosition", "signalNeedsDetails", "signalModerationStatus", "signalModerationReason",
  "signalModerationReasonKind", "signalModerationPosition", "signalReason", "signalOutcome", "signalEffect", "affectedSignalIds"] as const;
export function isSignalOutcome(value: unknown): value is HelpSignalTerminalOutcome {
  return value === "accepted" || value === "rejected" || value === "superseded";
}
export function isSignalEffect(value: unknown): value is HelpSignalReviewEffect {
  return value === "none" || value === "needs-details" || value === "needs-review" || value === "outdated" || value === "duplicate";
}
export function validSignalEffect(kind: HelpSignalKind, outcome: HelpSignalTerminalOutcome, effect: HelpSignalReviewEffect): boolean {
  return outcome !== "accepted" ? effect === "none" : effect === (kind === "solution-outdated" ? "outdated" : kind);
}
function flagBaseline(value: unknown, solution: boolean, locale: boolean, visibility: boolean, helpModeration: boolean, duplicate: boolean, signal: boolean): TopicPreparation | null {
  const keys = signal ? [...flagFields, ...signalFields] : duplicate ? [...flagFields, ...duplicateFields] : helpModeration ? [...flagFields, ...moderationFields] : visibility ? [...flagFields, ...visibilityFields] : locale ? [...flagFields, ...localeFields] : solution ? [...flagFields, ...solutionFields] : flagFields;
  if (!Array.isArray(value) || value.length !== keys.length) return null;
  const fields: Record<string, unknown> = Object.create(null);
  for (const condition of value) {
    if (!exactKeys(condition, ["name", "value"]) || typeof condition.name !== "string" ||
        !keys.some(field => field === condition.name) || Object.hasOwn(fields, condition.name)) return null;
    fields[condition.name] = condition.value;
  }
  if (!exactKeys(fields, keys) || !nonblank(fields.topicId) || !nonblank(fields.titleRevisionId) ||
      !nonblank(fields.sectionId) || !intVersion(fields.visibilityVersion) || !decimal(fields.locationVersion) ||
      !decimal(fields.pinPosition) || typeof fields.isPinned !== "boolean" ||
      typeof fields.isClosed !== "boolean" || !intVersion(fields.closureVersion) ||
      typeof fields.isSolved !== "boolean" || !nullableId(fields.bestAnswerPostId) || !intVersion(fields.solutionVersion)) return null;
  const flags: TopicFlagPreparation = {
    topicId: fields.topicId, titleRevisionId: fields.titleRevisionId, sectionId: fields.sectionId,
    visibilityVersion: fields.visibilityVersion, locationVersion: fields.locationVersion,
    isPinned: fields.isPinned, pinPosition: fields.pinPosition,
    isClosed: fields.isClosed, closureVersion: fields.closureVersion,
    isSolved: fields.isSolved, bestAnswerPostId: fields.bestAnswerPostId, solutionVersion: fields.solutionVersion,
  };
  if (signal) {
    const ids = parseAffectedSignals(fields.affectedSignalIds);
    if (!nonblank(fields.signalId) || !isHelpSignalKind(fields.signalKind) ||
        !nullableId(fields.signalPostId) || !nullableId(fields.signalPostRevisionId) || !nullableVersion(fields.signalPostVisibilityVersion) ||
        !nullableId(fields.signalOriginalId) || !nullableId(fields.signalOriginalTitleRevisionId) ||
        !nullableVersion(fields.signalOriginalVisibilityVersion) ||
        !(fields.signalOriginalLocationVersion === null || decimal(fields.signalOriginalLocationVersion)) ||
        !(fields.signalOriginalDuplicatePosition === null || decimal(fields.signalOriginalDuplicatePosition)) ||
        !decimal(fields.signalDuplicatePosition) || typeof fields.signalNeedsDetails !== "boolean" ||
        !moderation(fields.signalModerationStatus) || !nullableId(fields.signalModerationReason) ||
        !(fields.signalModerationReasonKind === null || fields.signalModerationReasonKind === "best-answer-replaced") ||
        !(fields.signalModerationPosition === null || decimal(fields.signalModerationPosition)) || !nullableId(fields.signalReason) ||
        !isSignalOutcome(fields.signalOutcome) || !isSignalEffect(fields.signalEffect) ||
        !validSignalEffect(fields.signalKind, fields.signalOutcome, fields.signalEffect) ||
        typeof fields.affectedSignalIds !== "string" || !ids ||
        (fields.signalOutcome === "superseded" ? !ids.includes(fields.signalId) : ids.includes(fields.signalId)) ||
        (fields.signalOutcome === "rejected" && ids.length !== 0) ||
        (fields.signalEffect === "outdated" ? !fields.signalReason : fields.signalReason !== null)) return null;
    if ((fields.signalEffect === "needs-details" && fields.signalNeedsDetails) ||
        ((fields.signalEffect === "needs-review" || fields.signalEffect === "outdated") &&
          (!flags.isSolved || flags.bestAnswerPostId !== fields.signalPostId ||
            (fields.signalEffect === "needs-review" ? fields.signalModerationStatus !== null : fields.signalModerationStatus === "outdated"))) ||
        (fields.signalEffect === "duplicate" && (flags.isSolved || flags.bestAnswerPostId !== null))) return null;
    const solutionSignal = fields.signalKind === "needs-review" || fields.signalKind === "solution-outdated";
    const duplicateSignal = fields.signalKind === "duplicate";
    if (solutionSignal ? (!fields.signalPostId || !fields.signalPostRevisionId || fields.signalPostVisibilityVersion === null ||
        fields.signalModerationPosition === null)
      : [fields.signalPostId, fields.signalPostRevisionId, fields.signalPostVisibilityVersion, fields.signalModerationStatus,
        fields.signalModerationReason, fields.signalModerationReasonKind, fields.signalModerationPosition].some(v => v !== null)) return null;
    if (duplicateSignal ? (!fields.signalOriginalId || fields.signalOriginalId === flags.topicId ||
        !fields.signalOriginalTitleRevisionId || fields.signalOriginalVisibilityVersion === null ||
        fields.signalOriginalLocationVersion === null || fields.signalOriginalDuplicatePosition === null)
      : [fields.signalOriginalId, fields.signalOriginalTitleRevisionId, fields.signalOriginalVisibilityVersion,
        fields.signalOriginalLocationVersion, fields.signalOriginalDuplicatePosition].some(v => v !== null)) return null;
    return { ...flags, signalId: fields.signalId, signalKind: fields.signalKind,
      signalPostId: fields.signalPostId, signalPostRevisionId: fields.signalPostRevisionId, signalPostVisibilityVersion: fields.signalPostVisibilityVersion,
      signalOriginalId: fields.signalOriginalId, signalOriginalTitleRevisionId: fields.signalOriginalTitleRevisionId,
      signalOriginalVisibilityVersion: fields.signalOriginalVisibilityVersion, signalOriginalLocationVersion: fields.signalOriginalLocationVersion,
      signalOriginalDuplicatePosition: fields.signalOriginalDuplicatePosition, signalDuplicatePosition: fields.signalDuplicatePosition,
      signalNeedsDetails: fields.signalNeedsDetails, signalModerationStatus: fields.signalModerationStatus,
      signalModerationReason: fields.signalModerationReason, signalModerationReasonKind: fields.signalModerationReasonKind,
      signalModerationPosition: fields.signalModerationPosition, signalReason: fields.signalReason, signalOutcome: fields.signalOutcome,
      signalEffect: fields.signalEffect, affectedSignalIds: fields.affectedSignalIds };
  }
  if (duplicate) {
    if (typeof fields.topicHidden !== "boolean" || !nonblank(fields.originalTopicId) || fields.originalTopicId === flags.topicId ||
        !nullableId(fields.originalTitleRevisionId) || !nullableVersion(fields.originalVisibilityVersion) ||
        !(fields.originalLocationVersion === null || decimal(fields.originalLocationVersion)) ||
        !(fields.originalDuplicatePosition === null || decimal(fields.originalDuplicatePosition)) ||
        !nullableId(fields.relationshipId) || !nullableId(fields.pendingAppealId) || !decimal(fields.duplicatePosition) ||
        typeof fields.affectedSignalIds !== "string" || !parseAffectedSignals(fields.affectedSignalIds)) return null;
    return { ...flags, topicHidden: fields.topicHidden, originalTopicId: fields.originalTopicId,
      originalTitleRevisionId: fields.originalTitleRevisionId, originalVisibilityVersion: fields.originalVisibilityVersion,
      originalLocationVersion: fields.originalLocationVersion, originalDuplicatePosition: fields.originalDuplicatePosition, relationshipId: fields.relationshipId, pendingAppealId: fields.pendingAppealId,
      duplicatePosition: fields.duplicatePosition, affectedSignalIds: fields.affectedSignalIds };
  }
  if (helpModeration) {
    if (!flags.isSolved || !nonblank(fields.answerPostId) || fields.answerPostId !== flags.bestAnswerPostId ||
        !nonblank(fields.answerRevisionId) || !intVersion(fields.answerVisibilityVersion) ||
        !moderation(fields.moderationStatus) || !(fields.moderationReason === null || nonblank(fields.moderationReason)) ||
        !(fields.moderationReasonKind === null || fields.moderationReasonKind === "best-answer-replaced") ||
        !decimal(fields.moderationPosition) || typeof fields.affectedSignalIds !== "string" ||
        !parseAffectedSignals(fields.affectedSignalIds) ||
        (fields.moderationStatus === "outdated"
          ? (fields.moderationReasonKind === "best-answer-replaced" ? fields.moderationReason !== null : fields.moderationReason === null)
          : fields.moderationReason !== null || fields.moderationReasonKind !== null)) return null;
    return { ...flags, answerPostId: fields.answerPostId, answerRevisionId: fields.answerRevisionId,
      answerVisibilityVersion: fields.answerVisibilityVersion, moderationStatus: fields.moderationStatus,
      moderationReason: fields.moderationReason, moderationReasonKind: fields.moderationReasonKind,
      moderationPosition: fields.moderationPosition, affectedSignalIds: fields.affectedSignalIds };
  }
  if (visibility) {
    if (!nullableId(fields.postId) || typeof fields.topicHidden !== "boolean" || typeof fields.targetHidden !== "boolean" ||
        !nonblank(fields.targetRevisionId) || !intVersion(fields.targetVisibilityVersion) ||
        (fields.postId === null && (fields.topicHidden !== fields.targetHidden || fields.targetRevisionId !== flags.titleRevisionId ||
          fields.targetVisibilityVersion !== flags.visibilityVersion))) return null;
    return { ...flags, postId: fields.postId, topicHidden: fields.topicHidden, targetHidden: fields.targetHidden,
      targetRevisionId: fields.targetRevisionId, targetVisibilityVersion: fields.targetVisibilityVersion };
  }
  if (locale) {
    if (!nullableId(fields.postId) || !nonblank(fields.revisionId) || !nonblank(fields.sourceLocale) ||
        !nullableVersion(fields.postVisibilityVersion) || (fields.postId === null
          ? fields.postVisibilityVersion !== null || fields.revisionId !== flags.titleRevisionId
          : fields.postVisibilityVersion === null)) return null;
    return { ...flags, postId: fields.postId, revisionId: fields.revisionId, sourceLocale: fields.sourceLocale,
      postVisibilityVersion: fields.postVisibilityVersion };
  }
  if (!solution) return flags;
  if (!nullableId(fields.candidatePostId) || !nullableId(fields.candidateRevisionId) ||
      !nullableVersion(fields.candidateVisibilityVersion) || !moderation(fields.candidateModeration) ||
      !nullableId(fields.previousAnswerRevisionId) || !nullableVersion(fields.previousAnswerVisibilityVersion) ||
      !moderation(fields.previousAnswerModeration) || typeof fields.affectedSignalIds !== "string" ||
      !parseAffectedSignals(fields.affectedSignalIds)) return null;
  if (fields.candidatePostId === null
      ? [fields.candidateRevisionId, fields.candidateVisibilityVersion, fields.candidateModeration,
          fields.previousAnswerRevisionId, fields.previousAnswerVisibilityVersion, fields.previousAnswerModeration].some(v => v !== null)
      : fields.candidateRevisionId === null || fields.candidateVisibilityVersion === null ||
        (flags.bestAnswerPostId === null
          ? [fields.previousAnswerRevisionId, fields.previousAnswerVisibilityVersion, fields.previousAnswerModeration].some(v => v !== null)
          : fields.previousAnswerRevisionId === null || fields.previousAnswerVisibilityVersion === null)) return null;
  const replacesHelpAnswer = flags.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID &&
    fields.candidatePostId !== null && flags.bestAnswerPostId !== null && fields.candidatePostId !== flags.bestAnswerPostId;
  const previousAnswerModerationPosition = fields.previousAnswerModerationPosition;
  if (!decimal(previousAnswerModerationPosition) && previousAnswerModerationPosition !== null) return null;
  if (replacesHelpAnswer !== (previousAnswerModerationPosition !== null)) return null;
  return { ...flags, candidatePostId: fields.candidatePostId, candidateRevisionId: fields.candidateRevisionId,
    candidateVisibilityVersion: fields.candidateVisibilityVersion, candidateModeration: fields.candidateModeration,
    previousAnswerRevisionId: fields.previousAnswerRevisionId, previousAnswerVisibilityVersion: fields.previousAnswerVisibilityVersion,
    previousAnswerModeration: fields.previousAnswerModeration, previousAnswerModerationPosition, affectedSignalIds: fields.affectedSignalIds };
}

export function sameTopicState(a: TopicPreparation, b: TopicPreparation): boolean {
  return flagFields.every(key => a[key] === b[key]) &&
    preparedTopicHidden(a) === preparedTopicHidden(b);
}

/** Select only a declared supported topic step and its exact canonical baseline.
 * No request can supply a replacement target or expected state. */
export function selectPreparedTopicFlag(manifest: PreparedManifest, step: WriteStepInput, tool: TopicFlagWriteTool): TopicPreparation | null {
  if (manifest.taskId !== step.taskId || isStructureOperation(tool) || tool === "move_topic") return null;
  const selected = manifest.targets[step.targetIndex]?.steps[step.stepIndex];
  if (!selected || selected.op !== tool || !isValidInspectionInput(tool, selected.args) || !nonblank(selected.args.topicId) ||
      selected.target.kind !== topicWriteTargetKind(tool) ||
      selected.target.id !== (tool === "resolve_help_signal" ? selected.args.signalId : tool === "resolve_help_duplicate_appeal" ? selected.args.appealId : isPostTargetWrite(tool) ? selected.args.postId : selected.args.topicId)) return null;
  const baseline = flagBaseline(selected.preconditions, isSolutionWriteTool(tool), isLocaleWriteTool(tool), isVisibilityWriteTool(tool), tool === "set_help_solution_moderation", isDuplicateWriteTool(tool), tool === "resolve_help_signal");
  if (!baseline || baseline.topicId !== selected.args.topicId) return null;
  if (isSolutionPreparation(baseline) && baseline.candidatePostId !== (tool === "set_best_answer" ? selected.args.postId : null)) return null;
  if ((isLocalePreparation(baseline) || isVisibilityPreparation(baseline)) &&
      baseline.postId !== (isPostTargetWrite(tool) ? selected.args.postId : null)) return null;
  if (isSignalPreparation(baseline)) {
    const deps = signalDependencies(baseline);
    if (baseline.signalId !== selected.args.signalId ||
        (selected.args.resolution === "rejected" ? baseline.signalOutcome !== "rejected" :
          selected.args.resolution !== "accepted" || baseline.signalOutcome === "rejected") ||
        selected.dependencies.length !== deps.length || deps.some(key => !selected.dependencies.includes(key))) return null;
  }
  if (isDuplicatePreparation(baseline)) {
    const expectedDependencies = ["topic:" + baseline.topicId, "topic:" + baseline.originalTopicId,
      ...parseAffectedSignals(baseline.affectedSignalIds)!.map(id => "help-signal:" + id)];
    if (selected.dependencies.length !== expectedDependencies.length || expectedDependencies.some(key => !selected.dependencies.includes(key))) return null;
    const appeal = tool === "resolve_help_duplicate_appeal";
    if (appeal ? (baseline.originalTitleRevisionId !== null || baseline.originalVisibilityVersion !== null ||
          baseline.originalLocationVersion !== null || baseline.originalDuplicatePosition !== null || baseline.pendingAppealId !== selected.args.appealId ||
          !baseline.pendingAppealId || !baseline.relationshipId || baseline.affectedSignalIds !== "[]" ||
          (selected.args.resolution !== "accepted" && selected.args.resolution !== "rejected"))
        : (baseline.topicHidden || baseline.originalTitleRevisionId === null || baseline.originalVisibilityVersion === null ||
          baseline.originalLocationVersion === null || baseline.originalDuplicatePosition === null || (tool === "confirm_help_duplicate"
            ? baseline.originalTopicId !== selected.args.originalTopicId || baseline.relationshipId !== null ||
              baseline.pendingAppealId !== null || baseline.isSolved || baseline.bestAnswerPostId !== null
            : baseline.relationshipId === null || baseline.affectedSignalIds !== "[]"))) return null;
  }
  if (!isSignalPreparation(baseline) && !isDuplicatePreparation(baseline)) {
    const deps = ["topic:" + baseline.topicId, ...((isSolutionPreparation(baseline) || isModerationPreparation(baseline))
      ? parseAffectedSignals(baseline.affectedSignalIds)!.map(id => "help-signal:" + id) : [])];
    if (selected.dependencies.length !== deps.length || deps.some(key => !selected.dependencies.includes(key))) return null;
  }
  if (isModerationPreparation(baseline)) {
    try {
      if (normalizeHelpModerationReason(selected.args.status as HelpSolutionModerationStatus | null,
        selected.args.outdatedReason as string | null) !== selected.args.outdatedReason) return null;
    } catch { return null; }
  }
  if (isVisibilityPreparation(baseline) && (!nonblank(selected.args.reason) || selected.args.reason.includes("\0") ||
      Array.from(selected.args.reason).length > 2000)) return null;
  return baseline;
}
