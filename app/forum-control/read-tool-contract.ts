import { COMPLAINT_MAX_PAGE_INDEX } from "../../db/complaints-domain";
import { forumControlScopes, maxTaskSteps } from "./write-tool-contract";

/**
 * Model-facing read and preparation inputs. Native readers validate filters
 * and opaque cursors, and return closed protected projections.
 * A cursor is an opaque server-issued value, never an arbitrary query.
 */
export type Field =
  | { readonly type: "string"; readonly minLength?: number; readonly maxLength: number; readonly pattern?: string; readonly enum?: readonly string[] }
  | { readonly type: "boolean" | "null" }
  | { readonly anyOf: readonly Field[] }
  | { readonly type: "integer"; readonly minimum: number; readonly maximum: number }
  | { readonly type: "array"; readonly minItems: number; readonly maxItems: number; readonly uniqueItems?: boolean; readonly items: Field }
  | InputSchema;

export type InputSchema = {
  readonly type: "object";
  readonly additionalProperties: false;
  readonly properties: Readonly<Record<string, Field>>;
  readonly required: readonly string[];
};

export function object<P extends Record<string, Field>>(properties: P, required: readonly (keyof P & string)[] = []) {
  return { type: "object", additionalProperties: false, properties, required } as const;
}
const id = { type: "string", minLength: 1, maxLength: 2048 } as const;
const uuid = { type: "string", minLength: 36, maxLength: 36, pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" } as const;
const search = { type: "string", maxLength: 200 } as const;
const cursor = { type: "string", minLength: 1, maxLength: 8192 } as const;
const page = { type: "integer", minimum: 1, maximum: COMPLAINT_MAX_PAGE_INDEX + 1 } as const;
const empty = object({});
const browse = object({ search, cursor });
const paginated = object({ page });
const caseId = object({ caseId: id }, ["caseId"]);
const reviewPages = { reports: page, notes: page, evidence: page, context: page };
const history = object({
  area: id, monitor: id, origin: id, kind: id,
  from: { type: "string", minLength: 1, maxLength: 64 },
  until: { type: "string", minLength: 1, maxLength: 64 },
  cursor,
});

const reads = {
  read_admin_overview: empty,
  list_categories: browse,
  read_category: object({ categoryId: id, search, cursor }, ["categoryId"]),
  read_section: object({ sectionId: id }, ["sectionId"]),
  list_section_topics: object({ sectionId: id, search, cursor }, ["sectionId"]),
  search_topics: object({ search, cursor }, ["search"]),
  list_structure_destinations: object({ kind: { type: "string", maxLength: 12, enum: ["categories", "sections"] }, parent: id, search, cursor }),
  read_topic_move_context: object({ topicId: id }, ["topicId"]),
  read_topic: object({ topicId: id, cursor }, ["topicId"]),
  read_post_revisions: object({ topicId: id, postId: id, revisionId: id, cursor }, ["topicId", "postId"]),
  list_hidden_topics: object({ cursor }),
  list_hidden_posts: object({ cursor }),
  inspect_hidden_topic: object({ topicId: id }, ["topicId"]),
  inspect_hidden_post: object({ topicId: id, postId: id }, ["topicId", "postId"]),
  read_hidden_post_revisions: object({ topicId: id, postId: id, revisionId: id, cursor }, ["topicId", "postId"]),
  read_hidden_attachment: object({ topicId: id, postId: id, attachmentId: id }, ["topicId", "postId", "attachmentId"]),
  read_attention_signals: object({ cursor, group: { type: "string", maxLength: 32,
    enum: ["mixed", "needs-details", "duplicate", "solution-outdated", "appeals", "needs-review"] } }),
  read_attention_security: object({ cursor }),
  list_users: browse,
  read_user_profile: object({ userId: id }, ["userId"]),
  read_user_authorization: object({ userId: id }, ["userId"]),
  read_user_measures: object({ userId: id, cursor }, ["userId"]),
  list_measures: object({ cursor }),
  read_measure: object({ measureId: id }, ["measureId"]),
  read_role: object({ roleId: id }, ["roleId"]),
  read_owner_user_private_profile: object({ userId: id, cursor }, ["userId"]),
  list_complaint_cases: paginated,
  read_complaint_triage: caseId,
  read_complaint_review: object({ caseId: id, ...reviewPages }, ["caseId"]),
  read_complaint_context: object({ caseId: id, postId: id }, ["caseId", "postId"]),
  read_complaint_evidence: object({ caseId: id, attachmentId: id }, ["caseId", "attachmentId"]),
  list_resolved_complaints: paginated,
  read_complaint_history: object({ caseId: id, page }, ["caseId"]),
  list_pending_complaint_appeals: paginated,
  read_complaint_appeal: object({ caseId: id, appealId: id, ...reviewPages }, ["caseId", "appealId"]),
  read_complaint_appeal_context: object({ caseId: id, appealId: id, postId: id }, ["caseId", "appealId", "postId"]),
  read_complaint_appeal_evidence: object({ caseId: id, appealId: id, attachmentId: id }, ["caseId", "appealId", "attachmentId"]),
  read_complaint_priority_settings: empty,
  read_admin_history: object({ cursor }),
  read_super_admin_overview: empty,
  read_monitor_system: empty,
  read_monitor_accounts: empty,
  read_monitor_security: empty,
  read_monitor_forum: empty,
  read_monitor_localization: object({ cursor }),
  read_monitor_notifications: empty,
  read_monitor_files: empty,
  read_monitor_administration: empty,
  read_monitor_moderation: empty,
  read_monitor_background: empty,
  read_monitor_data: empty,
  read_monitor_integrations: empty,
  read_monitor_infrastructure: empty,
  read_owner_history: history,
  read_owner_event_log: history,
  read_registration_settings: empty,
  read_authorization_settings: object({ cursor }),
} as const satisfies Record<string, InputSchema>;

export type ReadToolName = keyof typeof reads;
export const readToolNames = Object.freeze(Object.keys(reads) as ReadToolName[]);
export function isReadToolName(name: unknown): name is ReadToolName {
  return typeof name === "string" && Object.hasOwn(reads, name);
}

export function readToolInputSchema(name: ReadToolName): InputSchema {
  return reads[name];
}

export function matchesInputSchema(schema: Field, value: unknown): boolean {
  if ("anyOf" in schema) return schema.anyOf.some(candidate => matchesInputSchema(candidate, value));
  switch (schema.type) {
    case "boolean": return typeof value === "boolean";
    case "null": return value === null;
    case "string":
      return typeof value === "string" && !value.includes("\0") &&
        Array.from(value).length >= (schema.minLength ?? 0) &&
        Array.from(value).length <= schema.maxLength &&
        (!schema.pattern || new RegExp(schema.pattern).test(value)) &&
        (!schema.enum || schema.enum.includes(value));
    case "integer":
      return typeof value === "number" && Number.isSafeInteger(value) &&
        value >= schema.minimum && value <= schema.maximum;
    case "array":
      return Array.isArray(value) && value.length >= schema.minItems &&
        value.length <= schema.maxItems && (!schema.uniqueItems || new Set(value).size === value.length) && Array.from(value).every(item => matchesInputSchema(schema.items, item));
    case "object": {
      if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
      const data = value as Record<string, unknown>;
      return schema.required.every(key => Object.hasOwn(data, key)) &&
        Object.keys(data).every(key => Object.hasOwn(schema.properties, key) &&
          matchesInputSchema(schema.properties[key], data[key]));
    }
  }
}

export function isValidReadToolInput(name: ReadToolName, input: unknown): boolean {
  return matchesInputSchema(reads[name], input);
}

// Preparation refers only to previously inspected, individual operations.
// There is no field for free-form arguments or a model-selected actor here.
const prepareModes = ["single", "compound", "bulk"] as const;
type PrepareMode = typeof prepareModes[number];
const prepareMode = { type: "string", maxLength: 16, enum: prepareModes } as const;
const inspectionIds = { type: "array", minItems: 1, maxItems: maxTaskSteps, uniqueItems: true, items: uuid } as const;
const targetStarts = { type: "array", minItems: 0, maxItems: maxTaskSteps - 1, uniqueItems: true,
  items: { type: "integer", minimum: 1, maximum: maxTaskSteps - 1 } } as const;

function nestedPreparation(mode: PrepareMode, maxTargets: number, minSteps: number, maxSteps: number) {
  return object({
    mode: { ...prepareMode, enum: [mode] },
    targets: { type: "array", minItems: 1, maxItems: maxTargets, items: object({
      steps: { ...inspectionIds, minItems: minSteps, maxItems: maxSteps },
    }, ["steps"]) },
  }, ["mode", "targets"]);
}
const singlePreparation = nestedPreparation("single", 1, 1, 1);
const compoundPreparation = nestedPreparation("compound", 1, 2, maxTaskSteps);
const bulkPreparation = object({
  mode: { ...prepareMode, enum: ["bulk"] }, inspectionIds, targetStarts,
}, ["mode", "inspectionIds", "targetStarts"]);

// JSON Schema cannot count or compare IDs across nested target arrays.
// A flat unique list makes both constraints structural. These implications
// additionally enforce that each boundary refers to a nonempty target.
const bulkBoundaryRules = Array.from({ length: maxTaskSteps - 1 }, (_, offset) => {
  const boundary = offset + 1;
  return {
    if: { properties: { targetStarts: { contains: { const: boundary } } } },
    then: { properties: { inspectionIds: { minItems: boundary + 1 } } },
  };
});

export const prepareTaskInputSchema = {
  ...object({ mode: prepareMode, targets: {
    type: "array", minItems: 1, maxItems: 1, items: object({ steps: inspectionIds }, ["steps"]),
  }, inspectionIds, targetStarts }, ["mode"]),
  description: "Single: one target with one inspection ID. Compound: one target with at least two ordered inspection IDs. Bulk: one flat ordered list of 1–100 unique inspectionIds and targetStarts, the zero-based positions at which additional independent targets begin (omit position 0; use [] for one target). Positions are interpreted in ascending order. Canonical operation identity and independence are checked against the saved inspections.",
  allOf: [{ anyOf: [singlePreparation, compoundPreparation, {
    ...bulkPreparation, allOf: bulkBoundaryRules,
  }] }],
} as const;

export const requestStatusInputSchema = object({ requestId: uuid }, ["requestId"]);
export const taskStatusInputSchema = object({ taskId: uuid, cursor }, ["taskId"]);

type NestedPreparation = { mode: PrepareMode; targets: Array<{ steps: string[] }> };

export function hasValidPreparedGroups(mode: PrepareMode, targets: NestedPreparation["targets"]): boolean {
  const schema = mode === "single" ? singlePreparation : mode === "compound" ? compoundPreparation
    : nestedPreparation("bulk", maxTaskSteps, 1, maxTaskSteps);
  if (!matchesInputSchema(schema, { mode, targets })) return false;
  const ids = targets.flatMap(target => target.steps);
  return ids.length <= maxTaskSteps && new Set(ids).size === ids.length;
}

export function parsePreparationInput(value: unknown): NestedPreparation | null {
  if (matchesInputSchema(bulkPreparation, value)) {
    const bulk = value as { inspectionIds: string[]; targetStarts: number[] };
    if (bulk.targetStarts.some(start => start >= bulk.inspectionIds.length)) return null;
    const starts = [0, ...bulk.targetStarts].sort((a, b) => a - b);
    return { mode: "bulk", targets: starts.map((start, index) => ({
      steps: bulk.inspectionIds.slice(start, starts[index + 1]),
    })) };
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  const nested = value as NestedPreparation;
  // Prior v1 callers, stored request envelopes, and stored manifest digests
  // remain compatible. The MCP descriptor advertises the canonical form.
  if (Object.keys(value).length !== 2 || !Object.hasOwn(value, "mode") || !Object.hasOwn(value, "targets") ||
      !prepareModes.includes(nested.mode) || !hasValidPreparedGroups(nested.mode, nested.targets)) return null;
  return nested;
}

export function isValidPrepareTaskInput(value: unknown): boolean {
  return parsePreparationInput(value) !== null;
}

// These operations create/use private transport records; the MCP annotation
// must not misrepresent that effect as a purely read-only tool.
export const readToolSecurity = {
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  _meta: { securitySchemes: [{ type: "oauth2", scopes: [forumControlScopes.read] }] },
} as const;

/** Stage A common read envelope. Stage C supplies each named reader's closed
 * canonical projection, not an arbitrary object/string result. A descriptor
 * is not published until that reader is connected. */
type ClosedProjectionSchema = {
  readonly type: "object";
  readonly additionalProperties: false;
  readonly properties: Readonly<Record<string, object>>;
  readonly required: readonly string[];
};

export function readToolDescriptor(name: ReadToolName, description: string, projection: ClosedProjectionSchema) {
  if (projection.type !== "object" || projection.additionalProperties !== false) {
    throw new Error("Read tool requires a closed projection schema");
  }
  return {
    name,
    description: description + (name === "read_post_revisions" || name === "read_hidden_post_revisions"
      ? " Without revisionId, nextCursor advances the revision list. If originalContentHasMore is true, read that item's id as revisionId without a cursor, then append originalContent chunks in originalContentOffset order by following nextCursor with the same arguments until null. Offsets count UTF-16 code units."
      : name === "read_monitor_data"
        ? " One native observation. To reconstruct an unflagged check’s aggregate, join source, id and each aggregateEntries.field with colons; use the same prefix for status and code. Monitor summary holds its four unprefixed totals. An omittedEntries count or aggregateMismatch marks incomplete aggregate coverage."
        : name === "read_monitor_localization"
          ? " Each page is a fresh, bounded native observation, not a continuation of a frozen snapshot. Follow nextCursor unchanged for remaining reachable detail rows; null ends the available details, not necessarily all records in storage. The native budget reader returns at most 20 windows; its windowsTruncated flag means some windows cannot be reached through this cursor."
          : name === "read_monitor_files" || name === "read_monitor_integrations"
            ? " Retained storage samples use fixed keys in storageSamples, with null denoting an unmeasured slot."
            : "") + " Reads the requested protected projection through a private transport request; it never performs a domain mutation.",
    inputSchema: readToolInputSchema(name),
    outputSchema: {
      type: "object", additionalProperties: false,
      properties: {
        requestId: { ...uuid }, op: { const: name },
        status: { enum: ["read-ok", "pending", "denied", "conflict", "stale", "unavailable", "outcome-unknown"] },
        code: { type: "string", minLength: 1, maxLength: 128 },
        result: {
          type: "object", additionalProperties: false,
          properties: {
            observedAt: { type: "string", format: "date-time" },
            coverage: { enum: ["complete", "partial", "unavailable"] },
            source: { enum: ["web", "localization", "combined", "placeholder"] },
            nextCursor: { anyOf: [cursor, { type: "null" }] },
            projection,
          },
          required: ["observedAt", "coverage", "source", "nextCursor", "projection"],
        },
      },
      required: ["requestId", "op", "status", "code"],
      allOf: [{
        if: { properties: { status: { const: "read-ok" } } },
        then: { required: ["result"] },
        else: { not: { required: ["result"] } },
      }],
    },
    ...readToolSecurity,
  } as const;
}
