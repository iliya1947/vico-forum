import { describe, expect, it } from "vitest";
import { hasIncompatibleOwnTaskEffects } from "./causal-preparation.server";
import { sha256Text } from "../localization/fingerprint";
import { isValidInspectionInput } from "./inspection-tool-contract";
import { canonicalJson } from "./transport-wire.server";
import { readPreparedTask, forumStructureReadDependency, taskDependenciesConflict, type PreparedTarget, type PreparedStep, type PreparedManifest } from "./prepared-task.server";
import { isTopicFlagWriteRequest, selectPreparedTopicFlag, type TopicFlagWriteTool } from "./pin-command.server";
import { isStructureControlId, hasStructureControlIdentities, selectPreparedStructure, structureReceipt, advanceStructurePreparation, verifyStructureReceipt } from "./structure-command.server";
import { selectPreparedMove, moveReceipt, verifyMoveReceipt, moveRequiresVisibility } from "./move-command.server";
import { taskProgressPage, taskProgressPageSize } from "./task-progress.server";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import type { TaskProgress } from "./request-store.server";

const taskId = "d4864c65-9aa2-41ad-8db2-dc57d6df495c";
const grantId = "grant-a";
const ids = ["82080d3f-680c-4e27-a1e6-72923ba80698", "972dba6e-72ae-4615-af82-c90c662cbdf1",
  "93e57862-515a-4c64-907b-e80f33ed49a4"];
function step(op: TopicFlagWriteTool, topicId: string, index: number, after?: number[]): PreparedStep {
  return {
    inspectionId: ids[index], op, args: { topicId }, summary: op, observedAt: "2026-11-29T00:00:00.000Z",
    target: { kind: "topic", id: topicId }, dependencies: ["topic:" + topicId],
    consequences: [], preconditions: Object.entries({
      topicId, titleRevisionId: "revision-" + topicId, sectionId: "section",
      visibilityVersion: 0, locationVersion: "0", isPinned: false, pinPosition: "0", isClosed: false, closureVersion: 0,
      isSolved: false, bestAnswerPostId: null, solutionVersion: 0,
    }).map(([name, value]) => ({ name, value })), ...(after ? { after } : {}),
  };
}
async function manifest(mode: PreparedManifest["mode"], targets: PreparedTarget[]): Promise<PreparedManifest> {
  return { taskId, mode, targets, digest: await sha256Text(canonicalJson({ version: 1, grantId, mode, targets })) };
}

describe("Stage E pre-confirmation causal admission", () => {
  const make = (op: PreparedStep["op"], args: Record<string, unknown>, facts: Record<string, string | number | boolean | null> = {}): PreparedStep =>
    ({ ...step("pin_topic", "one", 0), op, args, preconditions: Object.entries(facts).map(([name, value]) => ({ name, value })) });
  it("rejects terminal own effects without confusing independent or reversible transitions", () => {
    const hide = make("hide_topic", { topicId: "one", reason: "hide" });
    const restore = make("restore_topic", { topicId: "one", reason: "restore" });
    const close = make("close_topic", { topicId: "one" });
    expect(hasIncompatibleOwnTaskEffects([hide, close])).toBe(true);
    expect(hasIncompatibleOwnTaskEffects([hide, restore, close])).toBe(false);
    expect(hasIncompatibleOwnTaskEffects([hide, make("close_topic", { topicId: "two" })])).toBe(false);
    const lift = make("lift_measure", { measureId: "measure", reason: "lift" });
    const change = make("change_measure", { measureId: "measure" });
    expect(hasIncompatibleOwnTaskEffects([lift, change])).toBe(true);
    expect(hasIncompatibleOwnTaskEffects([change, lift])).toBe(false);
    expect(hasIncompatibleOwnTaskEffects([lift, make("change_measure", { measureId: "other" })])).toBe(false);
    const confirm = make("confirm_help_duplicate", { topicId: "one", originalTopicId: "two" },
      { originalTopicId: "two", affectedSignalIds: '["signal"]' });
    const review = make("resolve_help_signal", { topicId: "one", signalId: "signal", resolution: "accepted" }, { signalEffect: "duplicate" });
    expect(hasIncompatibleOwnTaskEffects([confirm, review])).toBe(true);
    expect(hasIncompatibleOwnTaskEffects([confirm, make("set_topic_solved", { topicId: "one" })])).toBe(true);
    expect(hasIncompatibleOwnTaskEffects([confirm, close])).toBe(false);
  });
  it("rejects finite counter exhaustion only for guaranteed increments", () => {
    const max = 2147483647;
    const close = make("close_topic", { topicId: "one" }, { closureVersion: max - 1, isClosed: false });
    const reopen = make("reopen_topic", { topicId: "one" }, { closureVersion: max - 1, isClosed: false });
    expect(hasIncompatibleOwnTaskEffects([close, reopen])).toBe(true);
    expect(hasIncompatibleOwnTaskEffects([reopen, close])).toBe(false);
    const hide = make("hide_post", { topicId: "one", postId: "post", reason: "Hide" },
      { targetVisibilityVersion: max - 1, targetHidden: false });
    const restore = make("restore_post", { topicId: "one", postId: "post", reason: "Restore" },
      { targetVisibilityVersion: max - 1, targetHidden: false });
    expect(hasIncompatibleOwnTaskEffects([hide, restore])).toBe(true);
    expect(hasIncompatibleOwnTaskEffects([restore, hide])).toBe(false);
    const solve = make("set_topic_solved", { topicId: "one" }, { solutionVersion: max - 1, isSolved: false });
    const answer = make("set_best_answer", { topicId: "one", postId: "post" },
      { solutionVersion: max - 1, bestAnswerPostId: null });
    expect(hasIncompatibleOwnTaskEffects([answer, solve])).toBe(true);
    const note = make("append_complaint_note", { caseId: "case", body: "Note" }, { caseVersion: max - 1 });
    const priority = make("set_complaint_priority_override", { caseId: "case", priority: 2 }, { caseVersion: max - 1 });
    expect(hasIncompatibleOwnTaskEffects([note, priority])).toBe(true);
    const create = make("create_category", { name: "New" },
      { resourceId: "ordinary-categories", structureVersion: "9223372036854775806", appendPosition: "3", plannedChanged: true });
    const rename = make("rename_category", { categoryId: "category", name: "New" },
      { resourceId: "category", structureVersion: "9223372036854775806", beforeName: "Old", beforePosition: "2", plannedChanged: true });
    expect(hasIncompatibleOwnTaskEffects([create, rename])).toBe(true);
    const move = (targetSectionId: string) => make("move_topic", { topicId: "one", targetSectionId },
      { oldSectionId: "old", locationVersion: "9223372036854775806" });
    expect(hasIncompatibleOwnTaskEffects([move("new"), move("another")])).toBe(true);
    expect(hasIncompatibleOwnTaskEffects([move("old"), move("new")])).toBe(false);
  });
  it("does not prepare a dependent cross-topic effect unsupported by the receipt reducer", () => {
    const confirm = { ...make("confirm_help_duplicate", { topicId: "primary", originalTopicId: "original" },
      { originalTopicId: "original", originalTitleRevisionId: "revision", affectedSignalIds: "[]" }), after: [0] };
    const solve = make("set_topic_solved", { topicId: "original" }, { isSolved: false });
    const pin = make("pin_topic", { topicId: "original" });
    expect(hasIncompatibleOwnTaskEffects([solve, confirm])).toBe(true);
    expect(hasIncompatibleOwnTaskEffects([pin, confirm])).toBe(false);
  });
  it("rejects a known structural neighbor or changed/no-op mismatch, while allowing independent renames and ordered appends", () => {
    const create = make("create_category", { name: "New" }, { resourceId: "ordinary-categories", appendPosition: "3", plannedChanged: true });
    const last = make("reorder_category", { categoryId: "last", direction: "down" },
      { resourceId: "last", beforePosition: "2", neighborId: null, neighborPosition: null, plannedChanged: false });
    const rename = make("rename_category", { categoryId: "last", name: "B" }, { resourceId: "last", beforeName: "A", beforePosition: "2", plannedChanged: true });
    const revert = make("rename_category", { categoryId: "last", name: "A" }, { resourceId: "last", beforeName: "A", beforePosition: "2", plannedChanged: false });
    expect(hasIncompatibleOwnTaskEffects([create, last])).toBe(true);
    expect(hasIncompatibleOwnTaskEffects([last, create])).toBe(false);
    expect(hasIncompatibleOwnTaskEffects([rename, revert])).toBe(true);
    expect(hasIncompatibleOwnTaskEffects([create, rename])).toBe(false);
    expect(hasIncompatibleOwnTaskEffects([create, make("create_category", { name: "Other" },
      { resourceId: "ordinary-categories", appendPosition: "3", plannedChanged: true })])).toBe(false);
  });
});

describe("Stage E immutable manifest and task-step coordinates", () => {
  it("resolves every exact coordinate of a compound or independent bulk manifest", async () => {
    const value = await manifest("bulk", [
      { targetIndex: 0, steps: [step("pin_topic", "one", 0), step("unpin_topic", "one", 1, [0])] },
      { targetIndex: 1, steps: [step("pin_topic", "two", 2)] },
    ]);
    const parsed = await readPreparedTask(value, grantId, taskId);
    expect(parsed).toEqual(value);
    if (!parsed) throw new Error("Expected valid manifest");
    expect(selectPreparedTopicFlag(parsed, { taskId, targetIndex: 0, stepIndex: 1 }, "unpin_topic"))
      .toMatchObject({ topicId: "one", pinPosition: "0" });
    expect(selectPreparedTopicFlag(parsed, { taskId, targetIndex: 1, stepIndex: 0 }, "pin_topic"))
      .toMatchObject({ topicId: "two" });
    expect(selectPreparedTopicFlag(parsed, { taskId, targetIndex: 0, stepIndex: 1 }, "pin_topic")).toBeNull();
    expect(selectPreparedTopicFlag(parsed, { taskId, targetIndex: 1, stepIndex: 1 }, "pin_topic")).toBeNull();
    const compound = await manifest("compound", value.targets.slice(0, 1));
    expect(await readPreparedTask(compound, grantId, taskId)).toEqual(compound);
  });

  it("rejects noncanonical stored structure names even with a recomputed digest", async () => {
    for (const [op, args] of [
      ["create_category", { name: "Archive" }],
      ["rename_category", { categoryId: "category", name: "Archive" }],
      ["create_section", { categoryId: "category", name: "Archive" }],
      ["rename_section", { sectionId: "section", name: "Archive" }],
    ] as const) {
      const valid = { ...step(op, "container", 0), args, dependencies: ["forum-structure"] };
      expect(await readPreparedTask(await manifest("single", [{ targetIndex: 0, steps: [valid] }]), grantId, taskId)).not.toBeNull();
      const raw = { ...valid, args: { ...args, name: " Archive " } };
      expect(await readPreparedTask(await manifest("single", [{ targetIndex: 0, steps: [raw] }]), grantId, taskId)).toBeNull();
      const duplicate = { ...raw, inspectionId: ids[1], after: [0] };
      expect(await readPreparedTask(await manifest("compound", [{ targetIndex: 0, steps: [valid, duplicate] }]), grantId, taskId)).toBeNull();
    }
  });

  it("rejects noncanonical stored forum arguments even with a recomputed manifest digest", async () => {
    const cases: [TopicFlagWriteTool, Record<string, unknown>, string, string][] = [
      ["correct_topic_title_locale", { topicId: "one", sourceLocale: "en-US" }, "sourceLocale", "EN-us"],
      ["correct_post_locale", { topicId: "one", postId: "post", sourceLocale: "en-US" }, "sourceLocale", "EN-us"],
      ["hide_topic", { topicId: "one", reason: "reason" }, "reason", "  reason  "],
      ["restore_topic", { topicId: "one", reason: "reason" }, "reason", "  reason  "],
      ["hide_post", { topicId: "one", postId: "post", reason: "reason" }, "reason", "  reason  "],
      ["restore_post", { topicId: "one", postId: "post", reason: "reason" }, "reason", "  reason  "],
      ["set_help_solution_moderation", { topicId: "one", status: "outdated", outdatedReason: "Old answer" },
        "outdatedReason", "  Ｏld   answer  "],
    ];
    for (const [op, args, field, noncanonical] of cases) {
      const valid = { ...step(op, "one", 0), args };
      expect(await readPreparedTask(await manifest("single", [{ targetIndex: 0, steps: [valid] }]), grantId, taskId)).not.toBeNull();
      const raw = { ...valid, args: { ...args, [field]: noncanonical } };
      expect(await readPreparedTask(await manifest("single", [{ targetIndex: 0, steps: [raw] }]), grantId, taskId)).toBeNull();
    }
  });

  it("rejects wrong grant, changed digest, noncontiguous target indices and altered task shape", async () => {
    const value = await manifest("single", [{ targetIndex: 0, steps: [step("pin_topic", "one", 0)] }]);
    expect(await readPreparedTask(value, "other-grant", taskId)).toBeNull();
    expect(await readPreparedTask({ ...value, targets: [{ targetIndex: 0, steps: [step("pin_topic", "two", 0)] }] },
      grantId, taskId)).toBeNull();
    expect(await readPreparedTask(await manifest("single", [{ targetIndex: 1, steps: [step("pin_topic", "one", 0)] }]),
      grantId, taskId)).toBeNull();
    expect(await readPreparedTask(await manifest("single", [{ targetIndex: 0, steps: [
      step("pin_topic", "one", 0), step("unpin_topic", "one", 1, [0]),
    ] }]), grantId, taskId)).toBeNull();
  });

  it("rejects missing or forged causal links, duplicate operations and dependent bulk targets even with a valid digest", async () => {
    for (const targets of [
      [{ targetIndex: 0, steps: [step("pin_topic", "one", 0), step("unpin_topic", "one", 1)] }],
      [{ targetIndex: 0, steps: [step("pin_topic", "one", 0), step("pin_topic", "two", 1, [0])] }],
      [{ targetIndex: 0, steps: [step("pin_topic", "one", 0), step("pin_topic", "one", 1, [0])] }],
    ]) expect(await readPreparedTask(await manifest("compound", targets), grantId, taskId)).toBeNull();
    const dependent = await manifest("bulk", [
      { targetIndex: 0, steps: [step("pin_topic", "one", 0)] },
      { targetIndex: 1, steps: [step("unpin_topic", "one", 1)] },
    ]);
    expect(await readPreparedTask(dependent, grantId, taskId)).toBeNull();
  });

  it("pages an ordered status without losing or renumbering steps, and binds the cursor to its task and grant", async () => {
    const progress: TaskProgress = { taskId, mode: "bulk", digest: "a".repeat(64), coverage: "manifest",
      steps: Array.from({ length: 23 }, (_, index) => ({
        targetIndex: Math.floor(index / 12), stepIndex: index % 12, op: "pin_topic", skipped: false,
      })) };
    const first = await taskProgressPage("secret", grantId, progress, undefined);
    expect(taskProgressPageSize).toBe(2);
    expect(first.steps).toEqual(progress.steps.slice(0, taskProgressPageSize));
    expect(first.nextCursor).not.toBeNull();
    const observed = [...first.steps];
    let cursor = first.nextCursor;
    while (cursor) {
      const page = await taskProgressPage("secret", grantId, progress, cursor);
      expect(page.steps.length).toBeGreaterThan(0);
      expect(page.steps.length).toBeLessThanOrEqual(taskProgressPageSize);
      observed.push(...page.steps);
      cursor = page.nextCursor;
    }
    expect(observed).toEqual(progress.steps);
    await expect(taskProgressPage("secret", "other-grant", progress, first.nextCursor)).rejects.toThrow();
    await expect(taskProgressPage("secret", grantId, { ...progress, taskId: ids[0] }, first.nextCursor)).rejects.toThrow();
    await expect(taskProgressPage("secret", grantId, { ...progress, digest: "b".repeat(64) }, first.nextCursor)).rejects.toThrow();
    await expect(taskProgressPage("secret", grantId, { ...progress, coverage: "receipts-only" }, first.nextCursor)).rejects.toThrow();
    await expect(taskProgressPage("secret", grantId, progress, JSON.stringify(["0".repeat(64), 10]))).rejects.toThrow();
  });

  it("requires exact candidate identity and a bounded, unique affected Help signal set", async () => {
    const initial = step("set_best_answer", "one", 0);
    initial.dependencies = ["topic:one", "help-signal:signal"];
    initial.args = { topicId: "one", postId: "answer" };
    initial.preconditions.push(...Object.entries({
      candidatePostId: "answer", candidateRevisionId: "revision-answer", candidateVisibilityVersion: 0,
      candidateModeration: null, previousAnswerRevisionId: null, previousAnswerVisibilityVersion: null,
      previousAnswerModeration: null, previousAnswerModerationPosition: null, affectedSignalIds: '["signal"]',
    }).map(([name, value]) => ({ name, value })));
    const value = await manifest("single", [{ targetIndex: 0, steps: [initial] }]);
    const parsed = await readPreparedTask(value, grantId, taskId);
    if (!parsed) throw new Error("Expected closed solution manifest");
    const coordinate = { taskId, targetIndex: 0, stepIndex: 0 };
    expect(selectPreparedTopicFlag(parsed, coordinate, "set_best_answer")).toMatchObject({ candidatePostId: "answer", affectedSignalIds: '["signal"]' });
    const changed = (name: string, value: string) => ({ ...parsed, targets: [{ targetIndex: 0, steps: [
      { ...initial, preconditions: initial.preconditions.map(condition => condition.name === name ? { ...condition, value } : condition) },
    ] }] });
    expect(selectPreparedTopicFlag(changed("candidatePostId", "other"), coordinate, "set_best_answer")).toBeNull();
    expect(selectPreparedTopicFlag(changed("affectedSignalIds", '["signal","signal"]'), coordinate, "set_best_answer")).toBeNull();
    expect(selectPreparedTopicFlag(changed("previousAnswerModerationPosition", "5"), coordinate, "set_best_answer")).toBeNull();

    const replacement = (position: string | null) => {
      const facts: Record<string, string | number | null> = { sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID,
        bestAnswerPostId: "former", previousAnswerRevisionId: "revision-former", previousAnswerVisibilityVersion: 1,
        previousAnswerModeration: "outdated", previousAnswerModerationPosition: position };
      return { ...parsed, targets: [{ targetIndex: 0, steps: [{ ...initial,
        preconditions: initial.preconditions.map(condition => Object.hasOwn(facts, condition.name)
          ? { ...condition, value: facts[condition.name] } : condition),
      }] }] };
    };
    expect(selectPreparedTopicFlag(replacement("5"), coordinate, "set_best_answer")).toMatchObject({
      previousAnswerModeration: "outdated", previousAnswerModerationPosition: "5",
    });
    expect(selectPreparedTopicFlag(replacement(null), coordinate, "set_best_answer")).toBeNull();
    expect(selectPreparedTopicFlag(replacement("05"), coordinate, "set_best_answer")).toBeNull();
  });

  it("binds source-locale preparation to the exact visible revision and post identity", async () => {
    const initial = step("correct_post_locale", "one", 0);
    initial.args = { topicId: "one", postId: "answer", sourceLocale: "he" };
    initial.target = { kind: "post", id: "answer" };
    initial.preconditions.push(...Object.entries({
      postId: "answer", revisionId: "answer-revision", sourceLocale: "en", postVisibilityVersion: 0,
    }).map(([name, value]) => ({ name, value })));
    const value = await manifest("single", [{ targetIndex: 0, steps: [initial] }]);
    const parsed = await readPreparedTask(value, grantId, taskId);
    if (!parsed) throw new Error("Expected closed locale manifest");
    const coordinate = { taskId, targetIndex: 0, stepIndex: 0 };
    expect(selectPreparedTopicFlag(parsed, coordinate, "correct_post_locale")).toMatchObject({
      postId: "answer", revisionId: "answer-revision", sourceLocale: "en", postVisibilityVersion: 0,
    });
    const changed = (patch: Partial<PreparedStep>) => ({ ...parsed, targets: [{ targetIndex: 0, steps: [{ ...initial, ...patch }] }] });
    expect(selectPreparedTopicFlag(changed({ target: { kind: "topic", id: "one" } }), coordinate, "correct_post_locale")).toBeNull();
    expect(selectPreparedTopicFlag(changed({ args: { ...initial.args, postId: "other" } }), coordinate, "correct_post_locale")).toBeNull();
    expect(selectPreparedTopicFlag(changed({ preconditions: initial.preconditions.filter(c => c.name !== "revisionId") }), coordinate, "correct_post_locale")).toBeNull();
    expect(selectPreparedTopicFlag(changed({ preconditions: initial.preconditions.map(c =>
      c.name === "postVisibilityVersion" ? { ...c, value: null } : c) }), coordinate, "correct_post_locale")).toBeNull();
  });

  it("binds visibility state and reason to the protected prepared target", async () => {
    const initial = step("hide_post", "one", 0);
    initial.args = { topicId: "one", postId: "answer", reason: "moderation" };
    initial.target = { kind: "post", id: "answer" };
    initial.preconditions.push(...Object.entries({
      postId: "answer", topicHidden: false, targetHidden: false, targetRevisionId: "answer-revision", targetVisibilityVersion: 0,
    }).map(([name, value]) => ({ name, value })));
    const value = await manifest("single", [{ targetIndex: 0, steps: [initial] }]);
    const parsed = await readPreparedTask(value, grantId, taskId);
    if (!parsed) throw new Error("Expected closed visibility manifest");
    const coordinate = { taskId, targetIndex: 0, stepIndex: 0 };
    expect(selectPreparedTopicFlag(parsed, coordinate, "hide_post")).toMatchObject({
      postId: "answer", topicHidden: false, targetHidden: false, targetRevisionId: "answer-revision", targetVisibilityVersion: 0,
    });
    const changed = (patch: Partial<PreparedStep>) => ({ ...parsed, targets: [{ targetIndex: 0, steps: [{ ...initial, ...patch }] }] });
    expect(selectPreparedTopicFlag(changed({ target: { kind: "topic", id: "one" } }), coordinate, "hide_post")).toBeNull();
    expect(selectPreparedTopicFlag(changed({ args: { ...initial.args, postId: "other" } }), coordinate, "hide_post")).toBeNull();
    expect(selectPreparedTopicFlag(changed({ args: { ...initial.args, reason: " " } }), coordinate, "hide_post")).toBeNull();
    expect(selectPreparedTopicFlag(changed({ preconditions: initial.preconditions.filter(c => c.name !== "topicHidden") }), coordinate, "hide_post")).toBeNull();
  });

  it("decodes exact Help moderation answer, state and terminal signal set", async () => {
    const initial = step("set_help_solution_moderation", "one", 0);
    initial.dependencies = ["topic:one", "help-signal:signal"];
    initial.args = { topicId: "one", status: "outdated", outdatedReason: "reason" };
    initial.preconditions = initial.preconditions.map(c => c.name === "isSolved" ? { ...c, value: true }
      : c.name === "bestAnswerPostId" ? { ...c, value: "answer" } : c);
    initial.preconditions.push(...Object.entries({
      answerPostId: "answer", answerRevisionId: "answer-revision", answerVisibilityVersion: 0,
      moderationStatus: null, moderationReason: null, moderationReasonKind: null, moderationPosition: "0", affectedSignalIds: '["signal"]',
    }).map(([name, value]) => ({ name, value })));
    const value = await manifest("single", [{ targetIndex: 0, steps: [initial] }]);
    const parsed = await readPreparedTask(value, grantId, taskId);
    if (!parsed) throw new Error("Expected closed moderation manifest");
    const coordinate = { taskId, targetIndex: 0, stepIndex: 0 };
    expect(selectPreparedTopicFlag(parsed, coordinate, "set_help_solution_moderation")).toMatchObject({
      answerPostId: "answer", moderationPosition: "0", affectedSignalIds: '["signal"]',
    });
    const changed = (name: string, value: string) => ({ ...parsed, targets: [{ targetIndex: 0, steps: [
      { ...initial, preconditions: initial.preconditions.map(c => c.name === name ? { ...c, value } : c) },
    ] }] });
    expect(selectPreparedTopicFlag(changed("answerPostId", "other"), coordinate, "set_help_solution_moderation")).toBeNull();
    expect(selectPreparedTopicFlag(changed("affectedSignalIds", '["signal","signal"]'), coordinate, "set_help_solution_moderation")).toBeNull();
    expect(selectPreparedTopicFlag(changed("moderationPosition", "01"), coordinate, "set_help_solution_moderation")).toBeNull();
  });

  it("binds duplicate and appeal preparation to the exact relationship and terminal effect", async () => {
    const initial = step("resolve_help_duplicate_appeal", "one", 0);
    initial.args = { topicId: "one", appealId: "appeal", resolution: "accepted" };
    initial.target = { kind: "help-duplicate-appeal", id: "appeal" };
    initial.dependencies = ["topic:one", "topic:original"];
    initial.preconditions.push(...Object.entries({ topicHidden: true, originalTopicId: "original",
      originalTitleRevisionId: null, originalVisibilityVersion: null, originalLocationVersion: null, originalDuplicatePosition: null, relationshipId: "relationship",
      pendingAppealId: "appeal", duplicatePosition: "7", affectedSignalIds: "[]" }).map(([name,value])=>({name,value})));
    const parsed = await readPreparedTask(await manifest("single", [{targetIndex:0, steps:[initial]}]), grantId, taskId);
    if (!parsed) throw new Error("Expected exact appeal manifest");
    const coordinate = {taskId, targetIndex:0, stepIndex:0};
    expect(selectPreparedTopicFlag(parsed,coordinate,"resolve_help_duplicate_appeal")).toMatchObject({relationshipId:"relationship",pendingAppealId:"appeal",topicHidden:true});
    const changed = (patch: Partial<PreparedStep>) => ({...parsed,targets:[{targetIndex:0,steps:[{...initial,...patch}]}]});
    expect(selectPreparedTopicFlag(changed({target:{kind:"topic",id:"one"}}),coordinate,"resolve_help_duplicate_appeal")).toBeNull();
    expect(selectPreparedTopicFlag(changed({dependencies:["topic:one"]}),coordinate,"resolve_help_duplicate_appeal")).toBeNull();
    expect(selectPreparedTopicFlag(changed({args:{...initial.args,appealId:"other"}}),coordinate,"resolve_help_duplicate_appeal")).toBeNull();
    expect(selectPreparedTopicFlag(changed({preconditions:initial.preconditions.filter(c=>c.name!=="relationshipId")}),coordinate,"resolve_help_duplicate_appeal")).toBeNull();
  });

  it("binds the exact signal kind, outcome, effect and terminal signal dependencies", async () => {
    const initial = step("resolve_help_signal", "one", 0);
    initial.args = { topicId:"one", signalId:"signal", resolution:"accepted" };
    initial.target = { kind:"help-signal", id:"signal" };
    initial.dependencies = ["topic:one","help-signal:signal","help-signal:sibling"];
    initial.preconditions.push(...Object.entries({ signalId:"signal", signalKind:"needs-details",
      signalPostId:null, signalPostRevisionId:null, signalPostVisibilityVersion:null, signalOriginalId:null,
      signalOriginalTitleRevisionId:null, signalOriginalVisibilityVersion:null, signalOriginalLocationVersion:null, signalOriginalDuplicatePosition:null,
      signalDuplicatePosition:"0", signalNeedsDetails:false, signalModerationStatus:null, signalModerationReason:null,
      signalModerationReasonKind:null, signalModerationPosition:null, signalReason:null, signalOutcome:"accepted",
      signalEffect:"needs-details", affectedSignalIds:'["sibling"]' }).map(([name,value])=>({name,value})));
    const parsed=await readPreparedTask(await manifest("single",[{targetIndex:0,steps:[initial]}]),grantId,taskId);
    if(!parsed)throw new Error("Expected exact signal manifest");
    const coordinate={taskId,targetIndex:0,stepIndex:0};
    expect(selectPreparedTopicFlag(parsed,coordinate,"resolve_help_signal")).toMatchObject({signalId:"signal",signalKind:"needs-details",signalOutcome:"accepted",signalEffect:"needs-details"});
    const changed=(patch:Partial<PreparedStep>)=>({...parsed,targets:[{targetIndex:0,steps:[{...initial,...patch}]}]});
    const condition=(name:string,value:string)=>changed({preconditions:initial.preconditions.map(c=>c.name===name?{...c,value}:c)});
    expect(selectPreparedTopicFlag(changed({target:{kind:"topic",id:"one"}}),coordinate,"resolve_help_signal")).toBeNull();
    expect(selectPreparedTopicFlag(condition("signalKind","duplicate"),coordinate,"resolve_help_signal")).toBeNull();
    expect(selectPreparedTopicFlag(condition("signalOutcome","superseded"),coordinate,"resolve_help_signal")).toBeNull();
    expect(selectPreparedTopicFlag(condition("affectedSignalIds",'["signal","sibling"]'),coordinate,"resolve_help_signal")).toBeNull();
    expect(selectPreparedTopicFlag(changed({dependencies:["topic:one","help-signal:signal"]}),coordinate,"resolve_help_signal")).toBeNull();
  });

  it("binds exact adjacent structure resource, version, and actual receipt", async () => {
    const initial = step("reorder_category", "one", 0);
    initial.args = { categoryId: "one", direction: "up" };
    initial.target = { kind: "category", id: "one" };
    initial.dependencies = ["forum-structure"];
    initial.preconditions = Object.entries({structureVersion:"9007199254740993",resourceId:"one",beforeName:"One",beforePosition:"3",
      parentCategoryId:null,targetCategoryId:null,neighborId:"two",neighborPosition:"1",appendPosition:null,plannedChanged:true}).map(([name,value])=>({name,value}));
    const parsed = await readPreparedTask(await manifest("single",[{targetIndex:0,steps:[initial]}]),grantId,taskId);
    if(!parsed)throw new Error("Expected exact structure manifest");
    const coordinate={taskId,targetIndex:0,stepIndex:0};
    const baseline=selectPreparedStructure(parsed,coordinate,"reorder_category");
    if(!baseline)throw new Error("Expected exact structure baseline");
    const effect=structureReceipt("reorder_category",{target:{kind:"category",id:"one"},changed:true,version:"9007199254740994",
      eventId:ids[0],sortPosition:"1",parentCategoryId:null,neighborId:"two",neighborPosition:"3"});
    if(!effect)throw new Error("Expected canonical structure receipt");
    expect(verifyStructureReceipt("reorder_category",baseline,effect)).toBe(true);
    expect(verifyStructureReceipt("reorder_category",baseline,{...effect,neighborId:"other"})).toBe(false);
    expect(advanceStructurePreparation("rename_category",{...baseline,neighborId:null,neighborPosition:null},[
      {op:"reorder_category",before:baseline,args:initial.args,receipt:effect}])).toMatchObject({structureVersion:effect.version,beforePosition:"1"});
    const changed=(patch:Partial<PreparedStep>)=>({...parsed,targets:[{targetIndex:0,steps:[{...initial,...patch}]}]});
    expect(selectPreparedStructure(changed({target:{kind:"category",id:"other"}}),coordinate,"reorder_category")).toBeNull();
    expect(selectPreparedStructure(changed({dependencies:["topic:one"]}),coordinate,"reorder_category")).toBeNull();
    expect(selectPreparedStructure(changed({preconditions:initial.preconditions.map(c=>c.name==="neighborPosition"?{...c,value:"4"}:c)}),coordinate,"reorder_category")).toBeNull();
  });

  it("keeps the same code-point identity boundary for all seven structure selectors and receipts", async () => {
    const coordinate = { taskId, targetIndex: 0, stepIndex: 0 };
    for (const resourceId of ["a".repeat(2047), "a".repeat(2048), "😀".repeat(1025), "😀".repeat(2048)]) {
      const parent = "p" + resourceId.slice(1 + (resourceId.startsWith("😀") ? 1 : 0));
      const neighbor = "n" + resourceId.slice(1 + (resourceId.startsWith("😀") ? 1 : 0));
      const destination = "d" + resourceId.slice(1 + (resourceId.startsWith("😀") ? 1 : 0));
      for (const op of ["create_category", "rename_category", "reorder_category", "create_section",
        "rename_section", "reorder_section", "reparent_section"] as const) {
        const create = op.startsWith("create_"), section = op.endsWith("section"), reorder = op.startsWith("reorder_");
        const id = op === "create_category" ? "ordinary-categories" : resourceId;
        const args = op === "create_category" ? { name: "New" } : op === "create_section" ? { categoryId: id, name: "New" }
          : op === "reparent_section" ? { sectionId: id, targetCategoryId: destination }
          : { [section ? "sectionId" : "categoryId"]: id, ...(reorder ? { direction: "up" } : { name: "New" }) };
        const facts = { structureVersion: "7", resourceId: id, beforeName: create ? null : "Old",
          beforePosition: create ? null : "2", parentCategoryId: section && !create ? parent : null,
          targetCategoryId: op === "create_section" ? id : op === "reparent_section" ? destination : null,
          neighborId: reorder ? neighbor : null, neighborPosition: reorder ? "1" : null,
          appendPosition: create || op === "reparent_section" ? "3" : null, plannedChanged: true };
        const target = { kind: section ? "section" : "category", id };
        const prepared: PreparedStep = { ...step(op, id, 0), args, target, dependencies: ["forum-structure"],
          preconditions: Object.entries(facts).map(([name, value]) => ({ name, value })) };
        expect(isValidInspectionInput(op, args)).toBe(true);
        expect(hasStructureControlIdentities(facts)).toBe(true);
        const parsed = await readPreparedTask(await manifest("single", [{ targetIndex: 0, steps: [prepared] }]), grantId, taskId);
        if (!parsed) throw Error("Expected valid structure manifest");
        const baseline = selectPreparedStructure(parsed, coordinate, op);
        expect(baseline).toEqual(facts);
        if (!baseline) throw Error("Expected valid structure baseline");
        const effect = structureReceipt(op, { target: { ...target, id: create ? ids[1] : id }, changed: true,
          eventId: ids[0], version: "8", sortPosition: facts.neighborPosition ?? facts.appendPosition ?? facts.beforePosition,
          parentCategoryId: facts.targetCategoryId ?? facts.parentCategoryId, neighborId: facts.neighborId,
          neighborPosition: reorder ? facts.beforePosition : null });
        if (!effect) throw Error("Expected valid structure receipt");
        expect(verifyStructureReceipt(op, baseline, effect)).toBe(true);
        expect(effect.target.id).toBe(create ? ids[1] : id);
      }
    }
    for (const invalid of ["", "a".repeat(2049), "😀".repeat(2049), "bad\nID", "\ud800", "help-solutions"]) {
      const baseline = { resourceId: "ordinary", parentCategoryId: null, targetCategoryId: null, neighborId: null };
      for (const key of ["resourceId", "parentCategoryId", "targetCategoryId", "neighborId"] as const)
        expect(hasStructureControlIdentities({ ...baseline, [key]: invalid })).toBe(false);
    }
    for (const id of ["a".repeat(2049), "😀".repeat(2049)]) {
      expect(isStructureControlId(id)).toBe(false);
      expect(isValidInspectionInput("rename_category", { categoryId: id, name: "New" })).toBe(false);
      expect(structureReceipt("rename_category", { target: { kind: "category", id }, changed: false,
        version: "7", sortPosition: "1", parentCategoryId: null, neighborId: null, neighborPosition: null })).toBeNull();
    }
    // Topic Move keeps its independent UTF-8 byte boundary.
    for (const [id, accepted] of [["a".repeat(2048), true], ["😀".repeat(512), true], ["😀".repeat(513), false]] as const) {
      const initial: PreparedStep = { ...step("move_topic", id, 0),
        args: { topicId: id, targetSectionId: "destination" }, dependencies: ["topic:" + id, forumStructureReadDependency],
        preconditions: Object.entries({ topicId: id, oldSectionId: "source", targetSectionId: "destination",
          oldCategoryId: "a", targetCategoryId: "b", structureVersion: "7", locationVersion: "2",
          visibilityVersion: 0, isHidden: false }).map(([name, value]) => ({ name, value })) };
      expect(selectPreparedMove(await manifest("single", [{ targetIndex: 0, steps: [initial] }]), coordinate) !== null).toBe(accepted);
    }
  });

  it("binds source-free Move facts and exact independent versions", async () => {
    const initial=step("move_topic","one",0);
    initial.args={topicId:"one",targetSectionId:"destination"};
    initial.dependencies=["topic:one",forumStructureReadDependency];
    initial.preconditions=Object.entries({topicId:"one",oldSectionId:"source",targetSectionId:"destination",
      oldCategoryId:"a",targetCategoryId:"b",structureVersion:"9007199254740993",locationVersion:"9007199254740994",
      visibilityVersion:7,isHidden:true}).map(([name,value])=>({name,value}));
    const parsed=await readPreparedTask(await manifest("single",[{targetIndex:0,steps:[initial]}]),grantId,taskId);
    if(!parsed)throw new Error("Expected Move manifest");
    const coordinate={taskId,targetIndex:0,stepIndex:0},baseline=selectPreparedMove(parsed,coordinate);
    if(!baseline)throw new Error("Expected Move baseline");
    expect(moveRequiresVisibility(parsed,coordinate,baseline)).toBe(true);
    const receipt=moveReceipt({target:{kind:"topic",id:"one"},changed:true,eventId:ids[0],
      version:"9007199254740995",structureVersion:baseline.structureVersion,oldSectionId:"source",currentSectionId:"destination",
      oldCategoryId:"a",targetCategoryId:"b",visibilityVersion:7,isHidden:true});
    if(!receipt)throw new Error("Expected Move receipt");
    expect(verifyMoveReceipt(baseline,receipt)).toBe(true);
    expect(verifyMoveReceipt(baseline,{...receipt,version:baseline.locationVersion})).toBe(false);
    expect(verifyMoveReceipt(baseline,{...receipt,structureVersion:"0"})).toBe(false);
    const changed=(patch:Partial<PreparedStep>)=>({...parsed,targets:[{targetIndex:0,steps:[{...initial,...patch}]}]});
    expect(selectPreparedMove(changed({dependencies:["topic:one"]}),coordinate)).toBeNull();
    expect(selectPreparedMove(changed({args:{...initial.args,targetSectionId:"other"}}),coordinate)).toBeNull();
    expect(selectPreparedMove(changed({preconditions:initial.preconditions.map(c=>c.name==="targetCategoryId"?{...c,value:"help-solutions"}:c)}),coordinate)).toBeNull();
  });

  it("admits independent Move readers but rejects same-topic and container-write bulk dependencies", async () => {
    const move = (topicId: string, index: number, destination = "destination-" + topicId): PreparedStep => ({
      ...step("move_topic", topicId, index),
      args: { topicId, targetSectionId: destination },
      dependencies: ["topic:" + topicId, forumStructureReadDependency],
      preconditions: Object.entries({ topicId, oldSectionId: "source-" + topicId, targetSectionId: destination,
        oldCategoryId: "a", targetCategoryId: "b", structureVersion: "7", locationVersion: "2",
        visibilityVersion: 0, isHidden: false }).map(([name, value]) => ({ name, value })),
    });
    const first = move("one", 0), second = move("two", 1);
    const groups = [{ targetIndex: 0, steps: [first] }, { targetIndex: 1, steps: [second] }];
    const parsed = await readPreparedTask(await manifest("bulk", groups), grantId, taskId);
    if (!parsed) throw new Error("Expected independent Move manifest");
    expect(selectPreparedMove(parsed, { taskId, targetIndex: 0, stepIndex: 0 })).toMatchObject({ topicId: "one", structureVersion: "7" });
    expect(selectPreparedMove(parsed, { taskId, targetIndex: 1, stepIndex: 0 })).toMatchObject({ topicId: "two", structureVersion: "7" });
    expect(taskDependenciesConflict(first.dependencies, second.dependencies)).toBe(false);
    expect(taskDependenciesConflict(first.dependencies, ["forum-structure"])).toBe(true);
    expect(taskDependenciesConflict(["forum-structure"], second.dependencies)).toBe(true);
    expect(taskDependenciesConflict(first.dependencies, ["topic:one"])).toBe(true);
    const sameTopic = move("one", 1, "different");
    expect(selectPreparedMove(await manifest("single", [{ targetIndex: 0, steps: [sameTopic] }]), { taskId, targetIndex: 0, stepIndex: 0 })).not.toBeNull();
    expect(await readPreparedTask(await manifest("bulk", [groups[0], { targetIndex: 1, steps: [sameTopic] }]), grantId, taskId)).toBeNull();
    const structure: PreparedStep = { ...step("rename_category", "category", 2), args: { categoryId: "category", name: "Renamed" },
      target: { kind: "category", id: "category" }, dependencies: ["forum-structure"],
      preconditions: Object.entries({ structureVersion: "7", resourceId: "category", beforeName: "Original", beforePosition: "0",
        parentCategoryId: null, targetCategoryId: null, neighborId: null, neighborPosition: null, appendPosition: null,
        plannedChanged: true }).map(([name, value]) => ({ name, value })) };
    expect(selectPreparedStructure(await manifest("single", [{ targetIndex: 0, steps: [structure] }]), { taskId, targetIndex: 0, stepIndex: 0 }, "rename_category")).not.toBeNull();
    expect(await readPreparedTask(await manifest("bulk", [groups[0], { targetIndex: 1, steps: [structure] }]), grantId, taskId)).toBeNull();
    expect(await readPreparedTask(await manifest("bulk", [{ targetIndex: 0, steps: [structure] }, { targetIndex: 1, steps: [first] }]), grantId, taskId)).toBeNull();
    const wrongDependency = { ...parsed, targets: [{ targetIndex: 0, steps: [{ ...first, dependencies: ["topic:one", "forum-structure"] }] }, groups[1]] };
    expect(selectPreparedMove(wrongDependency, { taskId, targetIndex: 0, stepIndex: 0 })).toBeNull();
  });

  it("accepts only bounded exact write coordinates", () => {
    const request = { version: 1, tool: "unpin_topic", requestId: ids[0],
      arguments: { taskId, targetIndex: 0, stepIndex: 1 } };
    expect(isTopicFlagWriteRequest(request)).toBe(true);
    expect(isTopicFlagWriteRequest({ ...request, arguments: { ...request.arguments, stepIndex: 100 } })).toBe(false);
    expect(isTopicFlagWriteRequest({ ...request, arguments: { ...request.arguments, topicId: "forged" } })).toBe(false);
    expect(isTopicFlagWriteRequest({ ...request, tool: "close_topic" })).toBe(true);
    expect(isTopicFlagWriteRequest({ ...request, tool: "hide_topic" })).toBe(true);
    expect(isTopicFlagWriteRequest({ ...request, tool: "set_help_solution_moderation" })).toBe(true);
    expect(isTopicFlagWriteRequest({ ...request, tool: "confirm_help_duplicate" })).toBe(true);
    expect(isTopicFlagWriteRequest({ ...request, tool: "resolve_help_signal" })).toBe(true);
    expect(isTopicFlagWriteRequest({ ...request, tool: "create_category" })).toBe(true);
    expect(isTopicFlagWriteRequest({ ...request, tool: "reparent_section" })).toBe(true);
    expect(isTopicFlagWriteRequest({ ...request, tool: "move_topic" })).toBe(true);
    expect(isTopicFlagWriteRequest({ ...request, tool: "reactivate_account" })).toBe(false);
  });
});
