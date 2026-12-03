import { normalizeUserMeasureExpiry, normalizeUserMeasureRestrictions, userMeasureChangeNeeded } from "../../db/user-measures";
import { isAccountWriteTool } from "../../db/account-command";
import { isComplaintWriteTool } from "../../db/complaint-command";
import { isStructureOperation } from "../../db/forum-structure";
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
  // Native finite CAS counters are independent of unknown History positions.
  // Only a guaranteed increment can exhaust a counter.
  const counters = new Map<string, bigint>();
  const flags = new Map<string, boolean>();
  const i32 = 2147483647n, i64 = 9223372036854775807n;
  function advancesPastLimit(identity: string, initial: unknown, changed: boolean, limit: bigint): boolean {
    let current = counters.get(identity);
    if (current === undefined && (typeof initial === "number" && Number.isSafeInteger(initial) ||
        typeof initial === "string" && /^\d+$/.test(initial))) current = BigInt(initial as string | number);
    if (current === undefined) return false;
    if (changed && current >= limit) return true;
    counters.set(identity, current + (changed ? 1n : 0n));
    return false;
  }
  function flagChange(identity: string, initial: unknown, next: boolean): boolean {
    const before = flags.get(identity) ?? initial;
    flags.set(identity, next);
    return before !== next;
  }
  const closedCases = new Set<string>();
  const resolvedComplaintAppeals = new Set<string>();
  const liftedMeasures = new Set<string>();
  const measureConfigurations = new Map<string, { restrictions: string[]; expiresAt: string | null; version: number }>();
  let registrationVersion: number | undefined;
  const registrationFlags = new Map<string, boolean>();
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
  // Only known structural positions are tracked. An unaddressable planned
  // creation is represented by its inspection, never by a fabricated ID.
  type KnownPosition = { parent: string | null; position: bigint };
  const categoryPositions = new Map<string, KnownPosition>();
  const sectionPositions = new Map<string, KnownPosition>();
  const appendedCategories: KnownPosition[] = [];
  const appendedSections: KnownPosition[] = [];
  const sectionAppendEffects: { from: KnownPosition | undefined; to: KnownPosition }[] = [];
  const movedSections = new Set<string>();
  const names = new Map<string, string>();
  const position = (v: unknown): bigint | undefined => typeof v === "string" && /^\d+$/.test(v) ? BigInt(v) : undefined;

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
      if (op === "set_complaint_priority_weights" &&
          advancesPastLimit("complaint-settings", f.settingsVersion, true, i32)) return true;
      if (caseId && op !== "resolve_complaint_appeal" &&
          advancesPastLimit("complaint-case:" + caseId, f.caseVersion, true, i32)) return true;
      if (op === "decide_complaint" && caseId) closedCases.add(caseId);
      continue;
    }
    if (isAccountWriteTool(op)) {
      const facts = typeof f.facts === "string" ? record(JSON.parse(f.facts)) : {};
      const role = key(args.roleId), measure = key(args.measureId);
      if (role && deletedRoles.has(role)) return true;
      if (measure && liftedMeasures.has(measure)) return true;
      if (measure) {
        const m = record(facts.measure);
        const configuration = measureConfigurations.get(measure) ??
          (Array.isArray(m.restrictions) && m.restrictions.every(v => typeof v === "string") &&
            (m.expiresAt === null || typeof m.expiresAt === "string") && typeof m.version === "number"
            ? { restrictions: m.restrictions as string[], expiresAt: m.expiresAt, version: m.version } : undefined);
        if (configuration) {
          const transition = op !== "resolve_measure_appeal" || args.outcome === "accepted";
          if (transition && configuration.version >= 2147483647) return true;
          if (op === "change_measure" || (op === "resolve_measure_appeal" && args.remedy === "change")) {
            const next = { restrictions: normalizeUserMeasureRestrictions(args.restrictions), expiresAt: normalizeUserMeasureExpiry(args.expiresAt) };
            const changed = userMeasureChangeNeeded(configuration, next);
            if (op === "resolve_measure_appeal" && !changed) return true;
            measureConfigurations.set(measure, { ...next, version: configuration.version + Number(changed) });
          } else measureConfigurations.set(measure, configuration);
        }
      }
      if (op === "set_google_registration" || op === "set_email_registration") {
        const field = op === "set_google_registration" ? "googleRegistrationEnabled" : "emailRegistrationEnabled";
        const before = registrationFlags.get(field) ?? facts[field];
        if (registrationVersion === undefined && typeof f.revision === "string") registrationVersion = Number(f.revision);
        if (typeof before === "boolean" && typeof args.enabled === "boolean") {
          if (before !== args.enabled && registrationVersion !== undefined) {
            if (registrationVersion >= 2147483647) return true;
            registrationVersion++;
          }
          registrationFlags.set(field, args.enabled);
        }
      }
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

    if (isStructureOperation(op)) {
      if (advancesPastLimit("structure", f.structureVersion, f.plannedChanged === true, i64)) return true;
      const category = op.endsWith("category"), id = String(f.resourceId);
      const positions = category ? categoryPositions : sectionPositions;
      const appended = category ? appendedCategories : appendedSections;
      const parent = text(f.parentCategoryId) ?? null, targetParent = text(f.targetCategoryId) ?? null;
      const before = position(f.beforePosition), neighbor = text(f.neighborId), neighborBefore = position(f.neighborPosition);
      if (before !== undefined && !positions.has(id)) positions.set(id, { parent, position: before });
      if (neighbor && neighborBefore !== undefined && !positions.has(neighbor))
        positions.set(neighbor, { parent, position: neighborBefore });
      const current = positions.get(id);
      if (op.startsWith("rename_")) {
        const nameKey = (category ? "category:" : "section:") + id;
        const currentName = names.get(nameKey) ?? f.beforeName;
        if ((currentName !== args.name) !== f.plannedChanged) return true;
        names.set(nameKey, String(args.name));
      } else if (op.startsWith("reorder_") && current) {
        if (!category && (movedSections.has(id) || (neighbor && movedSections.has(neighbor)))) return true;
        const adjacent = neighbor ? positions.get(neighbor) : undefined;
        const direction = (p: bigint) => args.direction === "up" ? p < current.position : p > current.position;
        if (neighbor && (!adjacent || adjacent.parent !== current.parent || !direction(adjacent.position))) return true;
        // An inserted or relocated known sibling strictly nearer than the
        // approved neighbor proves that the frozen swap can no longer apply.
        const nearer = (p: KnownPosition) => p.parent === current.parent && direction(p.position) &&
          (!adjacent || (args.direction === "up" ? p.position > adjacent.position : p.position < adjacent.position));
        if (appended.some(nearer) || Array.from(positions.entries()).some(([other, p]) => other !== id && other !== neighbor && nearer(p))) return true;
        if (neighbor && adjacent) {
          positions.set(id, { ...current, position: adjacent.position });
          positions.set(neighbor, { ...adjacent, position: current.position });
        }
      } else if (op.startsWith("create_") || op === "reparent_section") {
        if (op === "reparent_section" && movedSections.has(id)) return true;
        const append = position(f.appendPosition);
        if (append !== undefined) {
          let next = append;
          // Match the existing receipt reducer's append boundary: a
          // removed tail cannot establish the new max without a new read.
          for (const { from, to } of category
            ? appended.map(to => ({ from: undefined, to })) : sectionAppendEffects) {
            if (from && from.parent === targetParent && from.position + 1n === next) return true;
            if (to.parent === targetParent && to.position >= next) next = to.position + 1n;
          }
          if (next > 9223372036854775807n) return true;
          const to = { parent: targetParent, position: next };
          if (op === "reparent_section") {
            movedSections.add(id);
            sectionAppendEffects.push({ from: current, to });
            positions.set(id, to);
          } else {
            appended.push(to);
            if (!category) sectionAppendEffects.push({ from: undefined, to });
          }
        }
      }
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
    // The existing receipt reducer can advance an original's title,
    // visibility, location, pin and closure; other cross-topic flag
    // dependencies have no such proof path. Reject before confirmation
    // rather than knowingly create an unexecutable dependent step.
    for (const index of step.after ?? []) {
      const prior = steps[index];
      const priorTopic = text(prior?.args.topicId);
      if (!priorTopic || priorTopic === topic) continue;
      if (op === "move_topic") {
        if (prior.op !== "move_topic") return true;
        continue;
      }
      if (prior.op === "resolve_help_signal" || isDuplicateWriteTool(prior.op)) continue;
      const hasOriginalProof = priorTopic === original &&
        (typeof f.originalTitleRevisionId === "string" || typeof f.signalOriginalTitleRevisionId === "string");
      if (!hasOriginalProof || !["move_topic", "pin_topic", "unpin_topic", "close_topic", "reopen_topic",
        "correct_topic_title_locale", "hide_topic", "restore_topic"].includes(prior.op)) return true;
    }
    if (op === "close_topic" || op === "reopen_topic") {
      const identity = "closure:" + topic;
      if (advancesPastLimit(identity, f.closureVersion, flagChange(identity, f.isClosed, op === "close_topic"), i32)) return true;
    }
    if (isVisibilityWriteTool(op)) {
      const identity = "visibility:" + (post ? "post:" + post : "topic:" + topic);
      if (advancesPastLimit(identity, f.targetVisibilityVersion, flagChange(identity, f.targetHidden, op.startsWith("hide_")), i32)) return true;
    }
    if (solution && advancesPastLimit("solution:" + topic, f.solutionVersion,
        op === "set_topic_solved" || previousAnswer !== post, i32)) return true;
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
      if (target && advancesPastLimit("location:" + topic, f.locationVersion, current !== target, i64)) return true;
      if (target) movedTopics.set(topic, target);
    }
  }
  return false;
}
