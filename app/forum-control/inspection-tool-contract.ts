import { PERMISSION_CATALOG } from "../authorization/catalog";
import { USER_MEASURE_RESTRICTION_IDS } from "../admin/user-measure-restrictions";
import { COMPLAINT_REASONS } from "../../db/complaints-domain";
import { object, matchesInputSchema, type Field, type InputSchema, readToolSecurity } from "./read-tool-contract";
import { writeTargetSchema, taskCoordinate, maxTaskSteps, writeToolDescriptor, writeToolNames, type WriteToolName } from "./write-tool-contract";

const text = (maxLength: number, minLength = 1) => ({ type: "string", minLength, maxLength } as const);
const id = text(2048);
const complaintId = text(200);
const uuid = { ...text(36, 36), pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" } as const;
const createdId = fields({ createdBy: uuid });
const roleReference = { anyOf: [id, createdId] } as const;
const measureReference = { anyOf: [uuid, createdId] } as const;
const reason = text(2000);
const name = text(200);
const enumString = <T extends string>(values: readonly T[]) =>
  ({ type: "string", minLength: 1, maxLength: Math.max(...values.map(value => value.length)), enum: values } as const);
const nullable = (field: Field) => ({ anyOf: [field, { type: "null" }] } as const);
const array = (items: Field, minItems: number, maxItems: number) =>
  ({ type: "array", minItems, maxItems, uniqueItems: true, items } as const);
const boolean = { type: "boolean" } as const;
const direction = enumString(["up", "down"]);
const resolution = enumString(["accepted", "rejected"]);
const restrictions = array(enumString(USER_MEASURE_RESTRICTION_IDS), 1, USER_MEASURE_RESTRICTION_IDS.length);
const permissions = array(enumString(PERMISSION_CATALOG), 0, PERMISSION_CATALOG.length);
const expiresAt = nullable({ ...text(64), pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{1,3})?(?:Z|[+-]\\d{2}:\\d{2})$" });
const priority = { type: "integer", minimum: 1, maximum: 3 } as const;

function fields<P extends Record<string, Field>>(properties: P) {
  return object(properties, Object.keys(properties) as (keyof P & string)[]);
}

const topic = fields({ topicId: id });
const post = { topicId: id, postId: id };
const measureAppeal = { measureId: uuid, appealId: uuid, explanation: reason };
const inspect = {
  pin_topic: topic,
  unpin_topic: topic,
  close_topic: topic,
  reopen_topic: topic,
  set_topic_solved: topic,
  set_best_answer: fields(post),
  correct_topic_title_locale: fields({ topicId: id, sourceLocale: text(128) }),
  correct_post_locale: fields({ ...post, sourceLocale: text(128) }),
  hide_topic: fields({ topicId: id, reason }),
  restore_topic: fields({ topicId: id, reason }),
  hide_post: fields({ ...post, reason }),
  restore_post: fields({ ...post, reason }),
  set_help_solution_moderation: fields({ topicId: id, status: nullable(enumString(["needs-review", "outdated"])), outdatedReason: nullable(reason) }),
  confirm_help_duplicate: fields({ topicId: id, originalTopicId: id }),
  remove_help_duplicate: topic,
  resolve_help_signal: fields({ topicId: id, signalId: id, resolution }),
  resolve_help_duplicate_appeal: fields({ topicId: id, appealId: id, resolution }),
  create_category: fields({ name }),
  rename_category: fields({ categoryId: id, name }),
  reorder_category: fields({ categoryId: id, direction }),
  create_section: fields({ categoryId: id, name }),
  rename_section: fields({ sectionId: id, name }),
  reorder_section: fields({ sectionId: id, direction }),
  reparent_section: fields({ sectionId: id, targetCategoryId: id }),
  move_topic: fields({ topicId: id, targetSectionId: id }),
  create_custom_role: fields({ slug: { ...text(63), pattern: "^[a-z][a-z0-9-]{0,62}$" }, displayName: name }),
  rename_custom_role: fields({ roleId: roleReference, displayName: name }),
  delete_custom_role: fields({ roleId: roleReference }),
  replace_role_grants: fields({ roleId: roleReference, permissions }),
  assign_user_role: fields({ userId: id, roleId: roleReference }),
  set_user_permission_override: fields({ userId: id, permission: enumString(PERMISSION_CATALOG), effect: nullable(enumString(["allow", "deny"])) }),
  create_measure: fields({ userId: id, restrictions, expiresAt, reason }),
  change_measure: fields({ measureId: measureReference, restrictions, expiresAt, reason }),
  lift_measure: fields({ measureId: measureReference, reason }),
  resolve_measure_appeal: fields({
    ...measureAppeal, outcome: resolution,
    remedy: nullable(enumString(["change", "lift"])), restrictions: nullable(restrictions), expiresAt,
  }),
  deactivate_account: fields({ userId: complaintId }),
  set_google_registration: fields({ enabled: boolean }),
  set_email_registration: fields({ enabled: boolean }),
  set_complaint_priority_override: fields({ caseId: complaintId, priority: nullable(priority) }),
  append_complaint_note: fields({ caseId: complaintId, body: text(10000) }),
  decide_complaint: fields({ caseId: complaintId, outcome: enumString(["confirmed", "not-confirmed"]), reasoning: text(10000) }),
  resolve_complaint_appeal: fields({ caseId: complaintId, appealId: complaintId, outcome: enumString(["upheld", "overturned"]), reasoning: text(10000) }),
  set_complaint_priority_weights: fields({ weights: fields(Object.fromEntries(COMPLAINT_REASONS.map(key => [key, priority]))) }),
} as const satisfies Record<WriteToolName, InputSchema>;

export type InspectionToolName = `inspect_${WriteToolName}`;
export const inspectionToolNames = Object.freeze(writeToolNames.map(name => `inspect_${name}` as const));

const nullValue = { type: "null" } as const;
const noMeasureConfiguration = { restrictions: nullValue, expiresAt: nullValue } as const;
const inspectionInputConditions = {
  set_help_solution_moderation: { anyOf: [
    fields({ topicId: id, status: enumString(["outdated"]),
      outdatedReason: { ...reason, pattern: "^(?![\\s\\S]*\\u0000)\\s*\\S" } }),
    fields({ topicId: id, status: nullable(enumString(["needs-review"])), outdatedReason: nullValue }),
  ] },
  resolve_measure_appeal: { anyOf: [
    fields({ ...measureAppeal, outcome: enumString(["rejected"]), remedy: nullValue, ...noMeasureConfiguration }),
    fields({ ...measureAppeal, outcome: enumString(["accepted"]), remedy: enumString(["lift"]), ...noMeasureConfiguration }),
    fields({ ...measureAppeal, outcome: enumString(["accepted"]), remedy: enumString(["change"]), restrictions, expiresAt }),
  ] },
} as const satisfies Partial<Record<WriteToolName, Field>>;

export function inspectionInputSchema(operation: WriteToolName): InputSchema & { readonly allOf?: readonly Field[] } {
  const schema = inspect[operation];
  if (operation === "set_help_solution_moderation" || operation === "resolve_measure_appeal") {
    return { ...schema, allOf: [inspectionInputConditions[operation]] };
  }
  return schema;
}

/** Shape admission only. Stage C owns canonical domain filters, permission
 * decisions, state capture, expected revisions and immutable persistence.
 * No inspection or task preparation can run a domain command. */
export function isValidInspectionInput(operation: WriteToolName, input: unknown): boolean {
  const { allOf, ...shape } = inspectionInputSchema(operation);
  return matchesInputSchema(shape, input) && (allOf?.every(condition => matchesInputSchema(condition, input)) ?? true);
}

/** A result reference names a previously inspected creation, not a live ID.
 * The schema admits it only in these exact target fields. */
export function createdIdReference(operation: WriteToolName, args: Record<string, unknown>) {
  const key = operation === "rename_custom_role" || operation === "delete_custom_role" ||
    operation === "replace_role_grants" || operation === "assign_user_role" ? "roleId"
    : operation === "change_measure" || operation === "lift_measure" ? "measureId" : null;
  if (!key || !matchesInputSchema(createdId, args[key])) return null;
  return { key, inspectionId: (args[key] as { createdBy: string }).createdBy,
    producer: key === "roleId" ? "create_custom_role" as const : "create_measure" as const };
}

const exactAffectedHelpSetOperations = new Set<WriteToolName>([
  "set_topic_solved", "set_best_answer", "set_help_solution_moderation", "confirm_help_duplicate", "resolve_help_signal",
]);

/** A distinct inspection descriptor for every canonical write. The schema
 * is intentionally not a generic op + args object. Not registered in the
 * fixture until the canonical inspection implementation is connected. */
export function inspectionToolDescriptor(operation: WriteToolName) {
  return {
    name: `inspect_${operation}` as const,
    description: "Inspect applicability and current state before requesting approval. " +
      writeToolDescriptor(operation).description.split(" Call only")[0] +
      (["rename_custom_role", "delete_custom_role", "replace_role_grants", "assign_user_role", "change_measure", "lift_measure"].includes(operation)
        ? " The " + (operation === "change_measure" || operation === "lift_measure" ? "measureId" : "roleId") +
          " argument may instead be {createdBy: inspectionId} of an earlier matching creation in the same target group. The actual ID comes only from the producer’s committed receipt." : "") +
      (operation === "create_category" || operation === "create_section" || operation === "create_custom_role" || operation === "create_measure"
        ? " The target is the intended collection, parent category, role slug, or user. It is not the created resource ID." : "") +
      (operation === "set_help_solution_moderation"
        ? " Only outdated accepts a reason: provide nonblank text of at most 1000 UTF-16 code units after NFKC normalization, trimming, and collapsing whitespace. For needs-review or null, outdatedReason must be null."
        : operation === "resolve_measure_appeal"
          ? " Reject with null remedy, restrictions and expiry. Accept with lift and null restrictions and expiry, or change with a nonempty restriction list and a timestamp or null expiry."
          : "") +
      (exactAffectedHelpSetOperations.has(operation)
        ? " The full set of pending Help signals this step would supersede must fit within 100 signals. At 101 or more, inspection or preparation rejects the whole step with help-signal-set-too-large; no partial plan is offered and no subset is changed. If rejected, explain the limit without requesting confirmation or splitting the action."
        : "") +
      " This inspection never executes the domain write. The private transport records the inspection request.",
    inputSchema: inspectionInputSchema(operation),
    outputSchema: inspectionResultSchema(operation),
    ...readToolSecurity,
  } as const;
}

const resultUuid = { type: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", minLength: 36, maxLength: 36 } as const;
const resultText = { type: "string", minLength: 1, maxLength: 10000 } as const;

function inspectedTargetReference(operation: WriteToolName) {
  switch (operation) {
    case "rename_custom_role": case "delete_custom_role": case "replace_role_grants":
      return { key: "roleId", kind: "role-from-receipt" } as const;
    case "change_measure": case "lift_measure":
      return { key: "measureId", kind: "measure-from-receipt" } as const;
    default: return null;
  }
}

/** Stage C fills these preflight facts from canonical locked state, never from
 * conversational input. No arbitrary state object or model-provided actor. */
export function inspectedStepSchema(operation: WriteToolName) {
  const reference = inspectedTargetReference(operation);
  const target = writeTargetSchema(operation, "attempted");
  const referenceTarget = reference ? { ...target, properties: { kind: { const: reference.kind }, id: uuid } } : null;
  return {
    type: "object", additionalProperties: false,
    properties: {
      inspectionId: resultUuid, op: { const: operation }, args: inspectionInputSchema(operation),
      summary: resultText,
      consequences: { type: "array", items: resultText, maxItems: 100 },
      observedAt: { type: "string", format: "date-time" },
      target: referenceTarget ? { oneOf: [target, referenceTarget] } : target,
      after: { type: "array", items: taskCoordinate, maxItems: maxTaskSteps - 1, uniqueItems: true },
      preconditions: { type: "array", maxItems: 50, items: {
        type: "object", additionalProperties: false, properties: {
          name: { type: "string", minLength: 1, maxLength: 64 },
          value: { type: ["string", "integer", "boolean", "null"] },
        }, required: ["name", "value"],
      } },
    },
    required: ["inspectionId", "op", "args", "summary", "consequences", "observedAt", "target", "preconditions"],
    ...(reference && referenceTarget ? { allOf: [{
      if: { properties: { args: { properties: { [reference.key]: createdId } } } },
      then: { properties: { target: referenceTarget } },
      else: { properties: { target } },
    }] } : {}),
  } as const;
}

function inspectionResultSchema(operation: WriteToolName) {
  return {
    type: "object", additionalProperties: false,
    properties: {
      requestId: resultUuid, op: { const: operation },
      status: { enum: ["read-ok", "pending", "denied", "conflict", "stale", "unavailable", "outcome-unknown"] },
      code: { type: "string", minLength: 1, maxLength: 128 },
      inspection: inspectedStepSchema(operation),
    },
    required: ["requestId", "op", "status", "code"],
    allOf: [{
      if: { properties: { status: { const: "read-ok" } } },
      then: { required: ["inspection"] },
      else: { not: { required: ["inspection"] } },
    }],
  } as const;
}
