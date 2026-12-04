import type { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { isBoundOwner } from "../app/authorization/owner";
import { complaintId, complaintText, ComplaintForbiddenError, ComplaintNotFoundError, ComplaintInputError, type ComplaintOutcome } from "./complaints-domain";
import { deriveAppealPolicy, type AppealState } from "./complaint-appeal-policy";
import type { ComplaintPriorityWeights } from "../app/complaints/queue-contract";
import { effectivePermission, PostgresAuthorizationRepository } from "./authorization-repository";
import { createAuthorizationCapability } from "./authorization-service";
import { withOwnerUserMeasureAdmission } from "./user-measure-policy";
import { ComplaintsService } from "./complaints-service";
import { DrizzleComplaintsRepository } from "./complaints-repository";
import { isValidInspectionInput } from "../app/forum-control/inspection-tool-contract";
import { canonicalJson } from "../app/forum-control/transport-wire.server";

export const complaintWriteTools = ["set_complaint_priority_override", "append_complaint_note", "decide_complaint", "resolve_complaint_appeal", "set_complaint_priority_weights"] as const;
export type ComplaintWriteTool = typeof complaintWriteTools[number];
export function isComplaintWriteTool(op: unknown): op is ComplaintWriteTool { return complaintWriteTools.some(value => value === op); }
export function complaintWritePermission(op: ComplaintWriteTool) {
  return op === "set_complaint_priority_weights" ? "forum.complaint.priority.manage" as const
    : op === "resolve_complaint_appeal" ? "forum.complaint.appeal.review" as const : "forum.complaint.review" as const;
}
type Database = Pick<Client, "query">;
type Args = Record<string, unknown>;
export interface PreparedComplaintAppeal extends AppealState { id: string; decisionId: string }
export interface ComplaintPreparation {
  caseId: string | null;
  caseVersion: number | null;
  caseState: "open" | "resolved" | null;
  targetId: string | null;
  initialDecisionId: string | null;
  initialOutcome: ComplaintOutcome | null;
  priorityOverride: number | null;
  appeals: string;
  reasons: string;
  recipientCount: number;
  settingsVersion: number | null;
  weights: string | null;
}
export class ComplaintCommandStale extends Error {}
export function normalizeComplaintArguments(op: ComplaintWriteTool, args: Args): Args {
  const result = { ...args };
  if (op !== "set_complaint_priority_weights") result.caseId = complaintId(args.caseId);
  if (op === "resolve_complaint_appeal") result.appealId = complaintId(args.appealId);
  if (op === "append_complaint_note") result.body = complaintText(args.body, 10000);
  if (op === "decide_complaint" || op === "resolve_complaint_appeal") result.reasoning = complaintText(args.reasoning, 10000);
  return result;
}
export const emptyComplaintPreparation: ComplaintPreparation = { caseId: null, caseVersion: null, caseState: null, targetId: null,
  initialDecisionId: null, initialOutcome: null, priorityOverride: null, appeals: "[]", reasons: "[]", recipientCount: 0,
  settingsVersion: null, weights: null };

/** One targeted bounded projection. No body, private note, participant identity,
 * evidence object key, credential or activity-write enters a preparation. */
export async function readComplaintPreparation(db: Database, caseId: string | null, settings: boolean): Promise<ComplaintPreparation> {
  let result = { ...emptyComplaintPreparation };
  if (caseId !== null) {
    const row = (await db.query<{ id: string; version: number; state: "open" | "resolved"; target_id: string;
      initial_decision_id: string | null; initial_outcome: ComplaintOutcome | null; priority_override: number | null; recipient_count: number;
      appeals: PreparedComplaintAppeal[]; reasons: string[] }>(`select c.id,c.version,c.state,c.target_id,c.initial_decision_id,c.priority_override,d.outcome initial_outcome,
        (select count(*)::int from (select t.affected_author_id user_id union select reporter_user_id from forum_complaints where case_id=c.id) recipients) recipient_count,
        coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'decisionId',a.decision_id,'ordinal',a.ordinal,'status',a.status,'outcome',a.outcome) order by a.ordinal)
          from (select id,decision_id,ordinal,status,outcome from forum_complaint_appeals where case_id=c.id order by ordinal limit 4) a),'[]'::jsonb) appeals,
        coalesce((select jsonb_agg(r.reason order by r.reason) from (select distinct reason from forum_complaints where case_id=c.id) r),'[]'::jsonb) reasons
        from forum_complaint_cases c join forum_complaint_targets t on t.id=c.target_id
        left join forum_complaint_decisions d on d.id=c.initial_decision_id and d.case_id=c.id where c.id=$1`, [caseId])).rows[0];
    if (!row) throw new ComplaintNotFoundError("case not found");
    if (row.initial_outcome !== null) deriveAppealPolicy(row.initial_outcome, row.appeals);
    else if (row.appeals.length) throw new Error("Appeal without initial Decision");
    result = { ...result, caseId: row.id, caseVersion: row.version, caseState: row.state, targetId: row.target_id,
      initialDecisionId: row.initial_decision_id, initialOutcome: row.initial_outcome, priorityOverride: row.priority_override,
      recipientCount: row.recipient_count, appeals: canonicalJson(row.appeals), reasons: canonicalJson(row.reasons) };
  }
  if (settings) {
    const row = (await db.query<{ version: number; weights: ComplaintPriorityWeights }>("select version,weights from forum_complaint_priority_settings where id=1")).rows[0];
    if (!row) throw new Error("Complaint priority settings missing");
    result.settingsVersion = row.version; result.weights = canonicalJson(row.weights);
  }
  return result;
}
export async function prepareComplaintCommand(db: Database, actor: string, owner: string, op: ComplaintWriteTool, args: Args): Promise<ComplaintPreparation> {
  if (!isValidInspectionInput(op, args) || canonicalJson(normalizeComplaintArguments(op, args)) !== canonicalJson(args))
    throw new ComplaintInputError("invalid-complaint-command");
  if (!isBoundOwner(actor, owner) || !await effectivePermission(db, actor, complaintWritePermission(op), owner)) throw new ComplaintForbiddenError();
  const state = await readComplaintPreparation(db, op === "set_complaint_priority_weights" ? null : complaintId(args.caseId),
    op === "set_complaint_priority_weights" || (op === "set_complaint_priority_override" && args.priority === null));
  if ((op === "set_complaint_priority_override" || op === "decide_complaint") && state.caseState !== "open")
    throw new ComplaintCommandStale("case-no-longer-open");
  if (op === "resolve_complaint_appeal") {
    const appeals = JSON.parse(state.appeals) as PreparedComplaintAppeal[];
    if (state.caseState !== "resolved" || !appeals.some(a => a.id === args.appealId && a.status === "pending" && a.decisionId === state.initialDecisionId))
      throw new ComplaintCommandStale("complaint-appeal-not-pending");
  }
  return state;
}

export interface ComplaintEffect {
  target: { kind: "complaint-case" | "complaint-appeal" | "complaint-priority-settings"; id: string };
  changed: true;
  version: string;
  eventId?: string;
  noteId?: string;
  decisionId?: string;
  decisionOutcome?: ComplaintOutcome;
  appealId?: string;
  appealOutcome?: "upheld" | "overturned";
  effectiveOutcome?: ComplaintOutcome;
  notificationCount: number;
}

/** The caller owns the PG transaction; native commands keep their operation
 * fingerprints, Case lock, immutable event and notification producers. */
export async function applyComplaintCommand(client: Client, actor: string, owner: string, op: ComplaintWriteTool, args: Args,
  commandId: string, before: ComplaintPreparation, admit: () => Promise<void>): Promise<ComplaintEffect> {
  const database = drizzle(client);
  const authorization = createAuthorizationCapability(new PostgresAuthorizationRepository(null, owner, undefined, { client, admit: async () => {} }));
  const service = new ComplaintsService(new DrizzleComplaintsRepository(database, undefined, withOwnerUserMeasureAdmission(owner), { admit }), authorization);
  const caseId = before.caseId;
  let entityId: string | undefined;
  if (op === "set_complaint_priority_weights") await service.savePrioritySettings(actor, { expectedVersion: before.settingsVersion!, weights: args.weights as ComplaintPriorityWeights });
  else if (op === "set_complaint_priority_override") await service.changePriority(actor, { caseId: caseId!, operationId: commandId,
    expectedVersion: before.caseVersion!, priority: args.priority as number | null });
  else if (op === "append_complaint_note") entityId = await service.addNote(actor, { caseId: caseId!, operationId: commandId, body: String(args.body) });
  else if (op === "decide_complaint") entityId = await service.decide(actor, { caseId: caseId!, operationId: commandId,
    expectedVersion: before.caseVersion!, outcome: args.outcome as ComplaintOutcome, reasoning: String(args.reasoning) });
  else entityId = await service.resolveAppeal(actor, { caseId: caseId!, appealId: String(args.appealId), operationId: commandId,
    outcome: args.outcome as "upheld" | "overturned", reasoning: String(args.reasoning) });
  const after = await readComplaintPreparation(client, caseId, before.settingsVersion !== null);
  if (op === "set_complaint_priority_weights") return { target: { kind: "complaint-priority-settings", id: "global" },
    changed: true, version: String(after.settingsVersion), notificationCount: 0 };
  const event = (await client.query<{ id: string; kind: string; entity_id: string }>(`select id,kind,coalesce(note_id,decision_id,appeal_id,case_id) entity_id
    from forum_complaint_events where case_id=$1 and actor_user_id=$2 and operation_id=$3`, [caseId, actor, commandId])).rows[0];
  const expectedKind = op === "set_complaint_priority_override" ? "priority-changed" : op === "append_complaint_note" ? "noted"
    : op === "decide_complaint" ? "decided" : "appeal-resolved";
  if (!event || event.kind !== expectedKind || event.entity_id !== (entityId ?? caseId)) throw new Error("Canonical complaint event missing");
  const notifications = op === "decide_complaint" || op === "resolve_complaint_appeal"
    ? (await client.query<{ count: number }>(`select count(*)::int count from forum_reply_notifications where ${op === "decide_complaint" ? "complaint_decision_id" : "complaint_appeal_id"}=$1`, [entityId])).rows[0].count : 0;
  if ((op === "decide_complaint" || op === "resolve_complaint_appeal") && notifications !== before.recipientCount)
    throw new Error("Canonical complaint notification fanout mismatch");
  return { target: { kind: op === "resolve_complaint_appeal" ? "complaint-appeal" : "complaint-case", id: op === "resolve_complaint_appeal" ? String(args.appealId) : caseId! },
    changed: true, version: String(after.caseVersion), eventId: event.id, notificationCount: notifications,
    ...(op === "append_complaint_note" ? { noteId: entityId } : {}),
    ...(op === "decide_complaint" ? { decisionId: entityId, decisionOutcome: args.outcome as ComplaintOutcome } : {}),
    ...(op === "resolve_complaint_appeal" ? { appealId: entityId, appealOutcome: args.outcome as "upheld" | "overturned",
      effectiveOutcome: deriveAppealPolicy(after.initialOutcome!, JSON.parse(after.appeals)).effectiveOutcome } : {}) };
}
