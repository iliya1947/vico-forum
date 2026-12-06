/**
 * Stage A: closed model-facing write-tool contract. This module declares
 * capabilities; it does not implement or authorize domain commands.
 * A prepared step owns the actual target, arguments and expected state.
 */
export const forumControlScopes = {
  read: "forum.control.read",
  write: "forum.control.write",
} as const;

const uuidPattern = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";
const uuid = { type: "string", pattern: uuidPattern, minLength: 36, maxLength: 36 } as const;
const index = { type: "integer", minimum: 0, maximum: 99 } as const;

export const writeStepInputSchema = {
  type: "object",
  additionalProperties: false,
  properties: { taskId: uuid, targetIndex: index, stepIndex: index },
  required: ["taskId", "targetIndex", "stepIndex"],
} as const;

export type WriteStepInput = {
  taskId: string;
  targetIndex: number;
  stepIndex: number;
};

export function parseWriteStepInput(value: unknown): WriteStepInput | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const fields = Object.keys(value);
  if (fields.length !== 3 || !writeStepInputSchema.required.every(key => Object.hasOwn(value, key))) return null;
  const { taskId, targetIndex, stepIndex } = value as Record<string, unknown>;
  if (typeof taskId !== "string" || taskId.length !== 36 || !new RegExp(uuidPattern).test(taskId) ||
      typeof targetIndex !== "number" || !Number.isSafeInteger(targetIndex) || targetIndex < index.minimum || targetIndex > index.maximum ||
      typeof stepIndex !== "number" || !Number.isSafeInteger(stepIndex) || stepIndex < index.minimum || stepIndex > index.maximum) return null;
  return { taskId, targetIndex, stepIndex };
}

const writeOperations = {
  pin_topic: ["Pin the prepared topic.", "topic"],
  unpin_topic: ["Unpin the prepared topic.", "topic"],
  close_topic: ["Close the prepared topic to new replies.", "topic"],
  reopen_topic: ["Reopen the prepared topic.", "topic"],
  set_topic_solved: ["Mark the prepared topic solved with administrative authority.", "topic"],
  set_best_answer: ["Select the prepared best answer with administrative authority.", "topic"],
  correct_topic_title_locale: ["Correct the prepared topic title source locale.", "topic"],
  correct_post_locale: ["Correct the prepared post source locale.", "post"],
  hide_topic: ["Hide the prepared topic from public access; requires a reason.", "topic"],
  restore_topic: ["Restore public access to the prepared topic; requires a reason.", "topic"],
  hide_post: ["Hide the prepared post from public access; requires a reason.", "post"],
  restore_post: ["Restore public access to the prepared post; requires a reason.", "post"],
  set_help_solution_moderation: ["Apply the prepared Help solution moderation state.", "topic"],
  confirm_help_duplicate: ["Confirm the prepared Help duplicate relationship.", "topic"],
  remove_help_duplicate: ["Remove the prepared Help duplicate relationship, including any prepared terminal outcome.", "topic"],
  resolve_help_signal: ["Resolve the prepared Help signal.", "help-signal"],
  resolve_help_duplicate_appeal: ["Resolve the prepared Help duplicate appeal.", "help-duplicate-appeal"],
  create_category: ["Create the prepared ordinary category; deletion is not supported.", "category"],
  rename_category: ["Rename the prepared ordinary category.", "category"],
  reorder_category: ["Reorder the prepared ordinary category.", "category"],
  create_section: ["Create the prepared ordinary section; deletion is not supported.", "section"],
  rename_section: ["Rename the prepared ordinary section.", "section"],
  reorder_section: ["Reorder the prepared ordinary section.", "section"],
  reparent_section: ["Move the prepared ordinary section and all its topics to its prepared category.", "section"],
  move_topic: ["Move the prepared ordinary topic to its prepared ordinary section.", "topic"],
  create_custom_role: ["Create the prepared custom role.", "role"],
  rename_custom_role: ["Rename the prepared custom role.", "role"],
  delete_custom_role: ["Delete the prepared custom role.", "role"],
  replace_role_grants: ["Replace the prepared role's permission grants.", "role"],
  assign_user_role: ["Assign the prepared role to the prepared user.", "user"],
  set_user_permission_override: ["Apply the prepared allow, deny or inherit override.", "user"],
  create_measure: ["Create the prepared administrative measure.", "measure"],
  change_measure: ["Change the prepared administrative measure restrictions or expiry.", "measure"],
  lift_measure: ["Lift the prepared administrative measure.", "measure"],
  resolve_measure_appeal: ["Resolve the prepared exact-measure appeal.", "measure-appeal"],
  deactivate_account: ["Deactivate the prepared foreign active account.", "user"],
  set_google_registration: ["Set the prepared Google new-registration flag.", "registration-settings"],
  set_email_registration: ["Set the prepared email/password new-registration flag.", "registration-settings"],
  set_complaint_priority_override: ["Set or reset the prepared open Case priority override.", "complaint-case"],
  append_complaint_note: ["Append the prepared immutable private moderator note.", "complaint-case"],
  decide_complaint: ["Record the prepared initial Complaint decision.", "complaint-case"],
  resolve_complaint_appeal: ["Record the prepared Complaint appeal outcome.", "complaint-appeal"],
  set_complaint_priority_weights: ["Set the prepared global Complaint reason-priority weights.", "complaint-priority-settings"],
} as const;

export type WriteToolName = keyof typeof writeOperations;

export function isWriteToolName(name: unknown): name is WriteToolName {
  return typeof name === "string" && Object.hasOwn(writeOperations, name);
}

/** Negative receipts identify the attempted object, not a committed effect.
 * A failed creation names its canonical intended subject/container instead
 * of pretending that a newly created resource exists. */
export function attemptedTargetKind(name: WriteToolName): string {
  switch (name) {
    case "create_custom_role": return "role-slug";
    case "create_measure": return "user";
    case "create_category": return "category-collection";
    case "create_section": return "category";
    default: return writeOperations[name][1];
  }
}

const statuses = [
  "pending", "committed", "not-committed", "denied", "conflict", "stale",
  "unavailable", "outcome-unknown", "skipped",
] as const;

// A noncommitted observation only carries identity and status, with an
// attempted target when supported by an independently verified negative receipt.
const writeObservationFields = new Set(["requestId", "taskId", "commandId", "op", "status", "code", "attemptedTarget"]);

function writeResultSchema(name: WriteToolName) {
  const targetKind = writeOperations[name][1];
  const account = ["create_custom_role", "rename_custom_role", "delete_custom_role", "replace_role_grants", "assign_user_role",
    "set_user_permission_override", "create_measure", "change_measure", "lift_measure", "resolve_measure_appeal", "deactivate_account",
    "set_google_registration", "set_email_registration"].includes(name);
  const complaint = ["set_complaint_priority_override", "append_complaint_note", "decide_complaint", "resolve_complaint_appeal", "set_complaint_priority_weights"].includes(name);
  const complaintWeights = name === "set_complaint_priority_weights";
  const complaintNote = name === "append_complaint_note";
  const complaintDecision = name === "decide_complaint";
  const complaintAppeal = name === "resolve_complaint_appeal";
  const complaintWithoutNotifications = complaint && !complaintDecision && !complaintAppeal;
  const measureAppeal = name === "lift_measure" || name === "resolve_measure_appeal";
  const deactivation = name === "deactivate_account";
  const localeCorrection = name === "correct_topic_title_locale" || name === "correct_post_locale";
  const helpModeration = name === "set_help_solution_moderation";
  const solution = name === "set_best_answer" || name === "set_topic_solved";
  const signal = name === "resolve_help_signal";
  const move = name === "move_topic";
  const structure = name === "create_category" || name === "rename_category" || name === "reorder_category" ||
    name === "create_section" || name === "rename_section" || name === "reorder_section" || name === "reparent_section";
  const duplicate = name === "confirm_help_duplicate" || name === "remove_help_duplicate" || name === "resolve_help_duplicate_appeal";
  const visibility = name === "hide_topic" || name === "restore_topic" || name === "hide_post" || name === "restore_post";
  const closure = name === "close_topic" || name === "reopen_topic";
  const topicFlag = closure || name === "pin_topic" || name === "unpin_topic";
  const shape = {
    type: "object",
    additionalProperties: false,
    properties: {
      requestId: uuid,
      taskId: uuid,
      commandId: uuid,
      op: { const: name },
      target: {
        type: "object",
        additionalProperties: false,
        properties: { kind: { const: targetKind }, id: { type: "string", minLength: 1 } },
        required: ["kind", "id"],
      },
      attemptedTarget: {
        type: "object", additionalProperties: false,
        properties: { kind: { const: attemptedTargetKind(name) }, id: { type: "string", minLength: 1, maxLength: 2048 } },
        required: ["kind", "id"],
      },
      status: { enum: statuses },
      code: { type: "string", minLength: 1 },
      changed: complaint ? { const: true } : { type: "boolean" },
      ...(measureAppeal ? { appealId: { type: ["string", "null"], minLength: 1, maxLength: 2048 },
        appealOutcome: { enum: name === "lift_measure" ? ["moot", null] : ["accepted", "rejected"] } } : {}),
      ...(deactivation ? { deactivatedAt: { type: "string", format: "date-time" }, retainAtLeastUntil: { type: "string", format: "date-time" } } : {}),
      ...(localeCorrection ? { revisionId: { type: "string", minLength: 1 } }
        : { version: { type: "string", pattern: complaint ? "^[1-9][0-9]{0,9}$" : "^(0|[1-9][0-9]{0,18})$" } }),
      ...(!complaintWeights ? { eventId: complaint || topicFlag ? uuid : { type: "string", minLength: 1, maxLength: 2048 } } : {}),
      ...(complaint ? { notificationCount: complaintWithoutNotifications ? { const: 0 }
        : { type: "integer", minimum: 0, maximum: 2147483647 } } : {}),
      ...(complaintNote ? { noteId: uuid } : {}),
      ...(complaintDecision ? { decisionId: uuid, decisionOutcome: { enum: ["confirmed", "not-confirmed"] } } : {}),
      ...(complaintAppeal ? { appealId: { type: "string", minLength: 1, maxLength: 200 },
        appealOutcome: { enum: ["upheld", "overturned"] }, effectiveOutcome: { enum: ["confirmed", "not-confirmed"] } } : {}),
      ...((helpModeration || duplicate || signal || solution) ? { supersededSignalIds: { type: "array", maxItems: 100, uniqueItems: true,
        items: { type: "string", minLength: 1, maxLength: 2048 } } } : {}),
      ...(move ? { structureVersion: { type: "string", pattern: "^(0|[1-9][0-9]{0,18})$" },
        oldSectionId: { type: "string", minLength: 1, maxLength: 2048 },
        currentSectionId: { type: "string", minLength: 1, maxLength: 2048 },
        oldCategoryId: { type: "string", minLength: 1, maxLength: 2048 },
        targetCategoryId: { type: "string", minLength: 1, maxLength: 2048 },
        visibilityVersion: { type: "integer", minimum: 0, maximum: 2147483647 },
        isHidden: { type: "boolean" } } : {}),
      ...(structure ? { sortPosition: { type: "string", pattern: "^(0|[1-9][0-9]{0,18})$" },
        parentCategoryId: { type: ["string", "null"], minLength: 1, maxLength: 2048 },
        neighborId: { type: ["string", "null"], minLength: 1, maxLength: 2048 },
        neighborPosition: { anyOf: [{ type: "null" }, { type: "string", pattern: "^(0|[1-9][0-9]{0,18})$" }] } } : {}),
      ...(signal ? { signalKind: { enum: ["needs-details", "needs-review", "solution-outdated", "duplicate"] },
        signalOutcome: { enum: ["accepted", "rejected", "superseded"] },
        signalEffect: { enum: ["none", "needs-details", "needs-review", "outdated", "duplicate"] },
        relationshipId: { type: ["string", "null"], minLength: 1, maxLength: 2048 } } : {}),
      ...(duplicate ? { relationshipId: { type: "string", minLength: 1, maxLength: 2048 },
        appealId: { type: ["string", "null"], minLength: 1, maxLength: 2048 },
        appealOutcome: { enum: ["accepted", "rejected", null] } } : {}),
    },
    required: ["requestId", "taskId", "op", "status", "code"],
  } as const;
  const effectFields = Object.keys(shape.properties).filter(field => !writeObservationFields.has(field));
  return {
    ...shape,
    allOf: [{
      if: { properties: { status: { const: "committed" } } },
      then: { required: ["commandId", "target", "changed", ...(complaint ? ["version", "notificationCount", ...(!complaintWeights ? ["eventId"] : []),
        ...(complaintNote ? ["noteId"] : []), ...(complaintDecision ? ["decisionId", "decisionOutcome"] : []),
        ...(complaintAppeal ? ["appealId", "appealOutcome", "effectiveOutcome"] : [])] : account ? ["version", ...(measureAppeal ? ["appealId", "appealOutcome"] : []), ...(deactivation ? ["deactivatedAt", "retainAtLeastUntil", "eventId"] : [])] : localeCorrection ? ["revisionId"] : move ? ["version", "structureVersion", "oldSectionId", "currentSectionId", "oldCategoryId", "targetCategoryId", "visibilityVersion", "isHidden"] : structure ? ["version", "sortPosition", "parentCategoryId", "neighborId", "neighborPosition"] : signal ? ["version", "supersededSignalIds", "signalKind", "signalOutcome", "signalEffect", "relationshipId", "eventId"] : duplicate ? ["version", "supersededSignalIds", "relationshipId", "appealId", "appealOutcome", "eventId"] : (helpModeration || solution) ? ["version", "supersededSignalIds"] : visibility || closure ? ["version"] : [])] },
      else: { not: { anyOf: effectFields.map(field => ({ required: [field] })) } },
    }, {
      if: { required: ["attemptedTarget"] },
      then: { required: ["commandId"], properties: { status: { enum: ["not-committed", "denied", "conflict", "stale", "unavailable"] } },
        not: { anyOf: [{ required: ["target"] }, { required: ["changed"] }] } },
    }, ...(account ? [{
      if: { properties: { status: { const: "committed" }, changed: { const: true } }, required: ["changed"] },
      then: { required: ["eventId"] },
    }] : []), ...(topicFlag ? [{
      // Native flag/closure no-ops do not produce History; transitions always do.
      if: { properties: { status: { const: "committed" } } },
      then: { anyOf: [
        { properties: { changed: { const: true } }, required: ["eventId"] },
        { properties: { changed: { const: false } }, not: { required: ["eventId"] } },
      ] },
    }] : [])],
  } as const;
}

export function writeToolDescriptor(name: WriteToolName) {
  return {
    name,
    description: writeOperations[name][0] +
      " Call only after the owner separately confirms the explained task in the current conversation. " +
      "Uses the immutable prepared step and submits a private GitHub delivery; never retries an unknown outcome. " +
      "A verified negative receipt identifies attemptedTarget, not a committed effect or a newly created resource.",
    inputSchema: writeStepInputSchema,
    outputSchema: writeResultSchema(name),
    annotations: {
      readOnlyHint: false,
      destructiveHint: name !== "create_custom_role",
      openWorldHint: false,
    },
    _meta: { securitySchemes: [{ type: "oauth2", scopes: [forumControlScopes.write] }] },
  } as const;
}

export const writeToolNames = Object.freeze(Object.keys(writeOperations) as WriteToolName[]);
