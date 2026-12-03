import { isAccountWriteTool } from "../../db/account-command";
import { isComplaintWriteTool } from "../../db/complaint-command";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { isDuplicateWriteTool, isVisibilityWriteTool, parseAffectedSignals } from "./pin-command.server";
import type { PreparedStep } from "./prepared-task.server";
import { canonicalJson, isRecord } from "./transport-wire.server";

type Facts = Record<string, unknown>;
const record = (value: unknown): Facts => isRecord(value) ? value : {};
const key = (value: unknown): string | undefined =>
  typeof value === "string" ? canonicalJson(value) : isRecord(value) && typeof value.createdBy === "string"
    ? canonicalJson({ createdBy: value.createdBy }) : undefined;
const text = (value: unknown): string | undefined => typeof value === "string" ? value : undefined;

/** Pre-confirmation guard, not a second executor: project only the guaranteed
 * effects of individually revalidated own-task steps. Do not invent IDs,
 * receipts, versions or live data. The existing canonical writers and causal
 * receipt reducers remain the authority at execution, including external races.
 * Scope is one ordered target; independent bulk targets already have a
 * separate dependency/identity admission check. */
export function hasIncompatibleOwnTaskEffects(steps: readonly PreparedStep[]): boolean {
  const closedCases = new Set<string>();
  const resolvedComplaintAppeals = new Set<string>();
  const liftedMeasures = new Set<string>();
  const resolvedMeasureAppeals = new Set<string>();
  const createdSlugs = new Set<string>();
  const deletedRoles = new Set<string>();
  const roleAssignmentDelta = new Map<string, number>();
  const explicitUserRole = new Map<string, string | null>();
  const hiddenTopics = new Map<string, boolean>();
  const hiddenPosts = new Map<string, boolean>();
  const solvedTopics = new Set<string>();
  const bestAnswers = new Map<string, string>();
  const changedHelpAnswers = new Set<string>();
  const duplicateChanges = new Set<string>();
  const ownDuplicates = new Map<string, string>();
  const terminalSignals = new Set<string>();
  const needsDetails = new Set<string>();
  const moderation = new Map<string, string | null>();
  const movedTopics = new Map<string, string>();

  function addAssignment(role: string | null, delta: number) {
    if (role !== null) roleAssignmentDelta.set(role, (roleAssignmentDelta.get(role) ?? 0) + delta);
  }
  function wouldDuplicateConflict(primary: string, original: string) {
    // Same native no-chain predicate used by duplicate confirmation/review:
    // neither primary nor proposed original may already be a duplicate;
    // a primary cannot itself have incoming active relationships.
    return ownDuplicates.has(primary) || ownDuplicates.has(original) ||
      Array.from(ownDuplicates.values()).includes(primary);
  }
  function consumeAffected(f: Facts) {
    for (const id of parseAffectedSignals(f.affectedSignalIds) ?? []) terminalSignals.add(id);
  }

  for (const { op, args, ...step } of steps) {
    const f = Object.fromEntries(step.preconditions.map(({ name, value }) => [name, value])) as Facts;
    if (isComplaintWriteTool(op)) {
      const caseId = text(args.caseId), appealId = text(args.appealId);
      if (caseId && closedCases.has(caseId) &&
          (op === "decide_complaint" || op === "set_complaint_priority_override")) return true;
      if (op === "resolve_complaint_appeal" && appealId) {
        if (resolvedComplaintAppeals.has(appealId)) return true;
        resolvedComplaintAppeals.add(appealId);
      }
      if (op === "decide_complaint" && caseId) closedCases.add(caseId);
      continue;
    }
    if (isAccountWriteTool(op)) {
      const facts = typeof f.facts === "string" ? record(JSON.parse(f.facts)) : {};
      const role = key(args.roleId), measure = key(args.measureId);
      if (role && deletedRoles.has(role)) return true;
      if (measure && liftedMeasures.has(measure)) return true;
      if (op === "create_custom_role") {
        const slug = String(args.slug);
        // A second creation of the same slug is not a new independent
        // identity. The current receipt reducer cannot rebase it.
        if (createdSlugs.has(slug)) return true;
        createdSlugs.add(slug);
      } else if (op === "assign_user_role" && role) {
        const userId = String(args.userId), user = record(facts.user);
        const before = explicitUserRole.has(userId) ? explicitUserRole.get(userId)!
          : user.explicitAssignment === true ? key(record(user.role).id) ?? null : null;
        addAssignment(before, -1);
        addAssignment(role, 1);
        explicitUserRole.set(userId, role);
      } else if (op === "delete_custom_role" && role) {
        if (typeof facts.assignments === "number" && facts.assignments + (roleAssignmentDelta.get(role) ?? 0) > 0)
          return true;
        deletedRoles.add(role);
      } else if (op === "resolve_measure_appeal") {
        const appealId = String(args.appealId);
        if (resolvedMeasureAppeals.has(appealId)) return true;
        resolvedMeasureAppeals.add(appealId);
        if (args.remedy === "lift" && measure) liftedMeasures.add(measure);
      } else if (op === "lift_measure" && measure) {
        liftedMeasures.add(measure);
      }
      // Account deactivation does not invalidate AP-10 operations on a
      // retained target; role/grant changes do not reduce bound Owner authority.
      continue;
    }

    const topic = text(args.topicId);
    if (!topic) continue;
    const post = text(args.postId), original = text(f.originalTopicId ?? f.signalOriginalId);
    const signalPost = text(f.signalPostId), answer = text(f.answerPostId);
    const previousAnswer = bestAnswers.get(topic) ?? text(f.bestAnswerPostId);
    const help = f.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID;
    const signal = op === "resolve_help_signal";
    const solution = op === "set_topic_solved" || op === "set_best_answer";
    const duplicate = isDuplicateWriteTool(op);
    const ordinary = !isVisibilityWriteTool(op) && op !== "move_topic" && op !== "resolve_help_duplicate_appeal";
    if (ordinary && hiddenTopics.get(topic) === true) return true;
    if (original && op !== "resolve_help_duplicate_appeal" && hiddenTopics.get(original) === true) return true;
    if ((op === "correct_post_locale" || op === "set_best_answer") && post && hiddenPosts.get(post) === true) return true;
    if (op === "set_best_answer" && previousAnswer && hiddenPosts.get(previousAnswer) === true) return true;
    if ((signalPost && hiddenPosts.get(signalPost) === true) || (answer && hiddenPosts.get(answer) === true)) return true;
    if (duplicate && duplicateChanges.has(topic)) return true; // changed relationship/appeal effect needs a new explanation
    if (solution && ownDuplicates.has(topic)) return true;
    if (op === "set_topic_solved" && solvedTopics.has(topic)) return true;
    if (op === "confirm_help_duplicate" && original &&
        (solvedTopics.has(topic) || bestAnswers.has(topic) || wouldDuplicateConflict(topic, original))) return true;
    if (changedHelpAnswers.has(topic) && (op === "set_help_solution_moderation" || (signal && signalPost) || op === "set_best_answer"))
      return true; // a different Help answer has different frozen moderation/signal effects
    if (signal) {
      const id = String(args.signalId), effect = f.signalEffect;
      if (terminalSignals.has(id)) return true;
      if (effect === "duplicate" && original &&
          (solvedTopics.has(topic) || bestAnswers.has(topic) || wouldDuplicateConflict(topic, original))) return true;
      if (effect === "needs-details" && needsDetails.has(topic)) return true;
      if (signalPost && args.resolution === "accepted" && moderation.has(signalPost) &&
          (f.signalKind === "needs-review" || f.signalKind === "solution-outdated")) {
        const status = moderation.get(signalPost);
        const eligible = (f.isSolved === true || solvedTopics.has(topic)) && previousAnswer === signalPost &&
          (f.signalKind === "needs-review" ? status === null : status !== "outdated");
        if (eligible !== (f.signalOutcome === "accepted")) return true;
      }
      terminalSignals.add(id);
      consumeAffected(f);
      if (effect === "needs-details") needsDetails.add(topic);
      if (signalPost && (effect === "needs-review" || effect === "outdated")) moderation.set(signalPost, effect);
      if (effect === "duplicate" && original) {
        ownDuplicates.set(topic, original);
        duplicateChanges.add(topic);
      }
    } else if (op === "hide_topic" || op === "restore_topic") hiddenTopics.set(topic, op === "hide_topic");
    else if ((op === "hide_post" || op === "restore_post") && post) hiddenPosts.set(post, op === "hide_post");
    else if (op === "set_topic_solved") {
      solvedTopics.add(topic);
      consumeAffected(f);
    } else if (op === "set_best_answer" && post) {
      if (previousAnswer !== post) {
        consumeAffected(f);
        if (help) changedHelpAnswers.add(topic);
        bestAnswers.set(topic, post);
      }
    } else if (op === "set_help_solution_moderation" && answer) {
      moderation.set(answer, text(args.status) ?? null);
      consumeAffected(f);
    } else if (duplicate) {
      duplicateChanges.add(topic);
      if (op === "confirm_help_duplicate" && original) ownDuplicates.set(topic, original);
      consumeAffected(f);
    } else if (op === "move_topic") {
      const old = text(f.oldSectionId), target = text(args.targetSectionId), current = movedTopics.get(topic) ?? old;
      if (target && (current === target) !== (old === target)) return true; // explained change/no-op cannot flip
      if (target) movedTopics.set(topic, target);
    }
  }
  return false;
}
