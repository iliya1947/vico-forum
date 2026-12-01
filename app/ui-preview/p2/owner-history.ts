import { OWNER_MONITORS } from "../../../db/owner-monitor-catalog";
import { parseOwnerHistoryCursor, ownerHistoryFilterOptions, type OwnerHistoryEntry, type OwnerHistoryOptions, type OwnerHistoryPage } from "../../../db/owner-sa02-history";
import type { OwnerSystemMonitoring, OwnerTimelineEntry } from "../../../db/owner-system-monitoring";
import { parseOwnerTimelineCursor } from "../../../db/owner-system-monitoring";
import type { P2ForumState } from "./forum-state";
import type { createP2MeasureState } from "./measure-state";
import type { createP2ComplaintsState } from "./complaints-state";

export const exactTime = (at: string) => at.replace(/\.(\d{3})Z$/, ".$1000Z");
export function cursorText(value: object, version: number): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return "v" + version + "." + btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(""))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const historyOrder = (a: OwnerHistoryEntry, b: OwnerHistoryEntry) =>
  compare(a.occurredAt, b.occurredAt) || compare(a.origin, b.origin) || compare(a.id, b.id);
const canonicalTime = (value: string | undefined) => value === undefined ? null
  : value.includes(".") ? exactTime(value) : value.replace(/Z$/, ".000000Z");

/** Small retained preview facts, not a copy of the production history repository. */
export function createP2OwnerHistory(forum: P2ForumState) {
  const additional: OwnerHistoryEntry[] = [];
  let measures: ReturnType<typeof createP2MeasureState> | undefined;
  let complaints: ReturnType<typeof createP2ComplaintsState> | undefined;
  function bindNativeSources(measureState: NonNullable<typeof measures>, complaintState: NonNullable<typeof complaints>) {
    measures = measureState;
    complaints = complaintState;
  }
  const monitorKeys = Object.values(OWNER_MONITORS).flat();
  const adminScopes = (kind: string) => monitorKeys.filter(monitorKey =>
    ownerHistoryFilterOptions({ monitorKey }).some(choice => choice.origin === "admin-history" && choice.kinds.includes(kind)));
  function nativeFacts(): OwnerHistoryEntry[] {
    const facts: OwnerHistoryEntry[] = [];
    function fact(origin: OwnerHistoryEntry["origin"], id: string, at: Date | string,
      monitorKeys: OwnerHistoryEntry["monitorKeys"], kind: string, source: string, values: OwnerHistoryEntry["values"]) {
      const occurredAt = exactTime(typeof at === "string" ? at : at.toISOString());
      facts.push({ origin, id, occurredAt, recordedAt: occurredAt, monitorKeys, kind, source, quality: null, values });
    }
    for (const row of forum.revisions.values()) {
      const post = row.kind === "post-body" ? forum.posts.get(row.contentId) : null;
      fact(row.kind === "topic-title" ? "forum-title-revision" : "forum-post-revision", row.id, row.createdAt,
        ["forum.content", "localization.content"], row.kind === "topic-title" ? "forum.titleRevisionCreated" : "forum.postRevisionCreated",
        row.kind === "topic-title" ? "forum_topic_title_revisions" : "forum_post_revisions",
        { actorUserId: row.authorId, topicId: row.kind === "topic-title" ? row.contentId : post?.topicId ?? null,
          ...(post ? { postId: post.id } : {}), revisionId: row.id, sourceLocale: row.sourceLocale });
    }
    for (const row of forum.history) {
      const change = row.change;
      const values: OwnerHistoryEntry["values"] = { actorUserId: row.actorId, targetId: change.targetId, targetType: change.targetType };
      if (change.targetType === "user") values.targetUserId = change.targetId;
      if (change.targetType === "user-measure") values.targetUserId = change.context.targetUserId;
      if (change.action === "settings.registrationChanged") {
        const {before,after} = change.context;
        Object.assign(values, { beforeGoogleEnabled: before.googleRegistrationEnabled, afterGoogleEnabled: after.googleRegistrationEnabled,
          beforeEmailEnabled: before.emailRegistrationEnabled, afterEmailEnabled: after.emailRegistrationEnabled,
          beforeVersion: String(before.version), afterVersion: String(after.version) });
      }
      if ("previousVersion" in change.context && typeof change.context.previousVersion === "string"
          && "version" in change.context && typeof change.context.version === "string") {
        values.beforeStructureVersion = change.context.previousVersion;
        values.afterStructureVersion = change.context.version;
        if ("before" in change.context) {
          const before = change.context.before, after = "after" in change.context ? change.context.after : null;
          values.beforeExists = before !== null;
          for (const [prefix, state] of [["before", before], ["after", after]] as const) {
            if (!state || typeof state !== "object") continue;
            const fields: [string, unknown][] = Object.entries(state);
            for (const [key, value] of fields) {
              if (["name","sortPosition","categoryId","categoryName","sectionId","sectionName"].includes(key) && typeof value === "string") {
                values[prefix + key[0]!.toUpperCase() + key.slice(1)] = value;
              }
            }
          }
        }
        const fields: [string, unknown][] = Object.entries(change.context);
        for (const [key, value] of fields) {
          if (["neighborId", "neighborBeforePosition", "neighborAfterPosition"].includes(key) && typeof value === "string") values[key] = value;
        }
      }
      fact("admin-history", row.id, row.at, adminScopes(change.action), change.action, "admin_history", values);
    }
    const complaint = complaints?.monitoring();
    for (const row of complaint?.events ?? []) {
      const target = complaint?.cases.find(c => c.id === row.caseId)?.target;
      const targetUserId = target?.kind === "post" ? forum.posts.get(target.postId)?.authorId
        : target ? forum.topics.get(target.topicId)?.authorId : null;
      fact("complaint-event", row.id, row.createdAt, ["moderation.complaints"], "complaint." + row.kind, "forum_complaint_events",
        { actorUserId: row.actorId, targetUserId: targetUserId ?? null, caseId: row.caseId, priority: row.priorityOverride,
          ...(row.kind === "submitted" ? { complaintId: row.entityId } : row.kind === "decided" ? { decisionId: row.entityId }
            : row.kind === "noted" ? { noteId: row.entityId } : row.kind === "appealed" || row.kind === "appeal-resolved" ? { appealId: row.entityId } : {}) });
    }
    for (const row of forum.signals.values()) {
      fact("help-signal-created", row.id, row.createdAt, ["moderation.help"], "help.signalCreated", "forum_help_signals",
        { actorUserId: row.submittedByUserId, topicId: row.topicId, signalId: row.id,
          signalKind: row.kind, postId: row.targetPostId, originalTopicId: row.proposedOriginalTopicId });
      if ((row.status === "withdrawn" || row.status === "superseded") && row.resolvedAt && row.resolvedAt >= row.createdAt
          && !(row.status === "superseded" && forum.history.some(event => event.change.action === "help.signalReviewed" && event.change.context.signalId === row.id))) {
        fact("help-signal-terminal", row.id, row.resolvedAt, ["moderation.help"], row.status === "withdrawn" ? "help.signalWithdrawn" : "help.signalSuperseded",
          "forum_help_signals", { actorUserId: row.resolvedByUserId, targetUserId: row.submittedByUserId, topicId: row.topicId, signalId: row.id });
      }
    }
    for (const row of forum.duplicates.values()) if (row.appeal) {
      // The fixture does not retain the appellant id separately; do not guess it from the topic author.
      fact("duplicate-appeal-created", row.appeal.id, row.appeal.createdAt, ["moderation.help"], "help.duplicateAppealCreated",
        "forum_help_duplicate_appeals", { actorUserId: null, appealId: row.appeal.id, relationshipId: row.id, topicId: row.topicId, originalTopicId: row.originalId });
    }
    for (const row of measures?.monitoring().appealRows ?? []) {
      const values = { actorUserId: row.appellantId, targetUserId: row.appellantId, appealId: row.id, measureId: row.measureId };
      fact("measure-appeal-created", row.id, row.createdAt, ["administration.measures"], "measure.appealCreated", "user_measure_appeals", values);
      if (row.status === "moot" && row.resolvedAt && row.resolvedAt >= row.createdAt) {
        fact("measure-appeal-moot", row.id, row.resolvedAt, ["administration.measures"], "measure.appealMoot", "user_measure_appeals",
          { ...values, actorUserId: null, actorSource: "unproven" });
      }
    }
    for (const row of forum.notifications.values()) {
      const values = { actorUserId: row.actorId, targetUserId: row.recipientId, notificationKind: row.kind,
        topicId: row.topicId, postId: row.postId, decisionId: row.kind === "complaint-decision"
          ? complaint?.cases.find(c => c.id === row.caseId)?.initialDecisionId ?? null : null, appealId: row.appealId ?? null };
      fact("notification-created", row.id, row.createdAt, ["notifications.inbox"], "notification.created", "forum_reply_notifications", values);
      if (row.readAt && row.readAt >= row.createdAt) fact("notification-first-read", row.id, row.readAt, ["notifications.inbox"],
        "notification.firstRead", "forum_reply_notifications", { ...values, actorUserId: row.recipientId });
    }
    for (const row of forum.attachments.monitoring().securityEvents) {
      fact("attachment-evidence", row.id, row.createdAt, ["security.attachments","files.assets"], "attachment.securityEvidence",
        "forum_attachment_security_events", { uploadId: row.uploadId, uploadedByUserId: row.uploadedByUserId,
          detectedType: row.detectedType, reason: row.reason, declaredByteSize: row.declaredByteSize });
    }
    return facts;
  }
  const coverage = (person?: string) => [{ reason: "moot-terminal-time-unproven" as const,
    count: String((measures?.monitoring().appealRows ?? []).filter(row => row.status === "moot" &&
      (!row.resolvedAt || row.resolvedAt < row.createdAt) && (!person || row.appellantId === person)).length) }];

  const operational = (): OwnerHistoryEntry[] => forum.baseline.domains.operationalFacts
    .filter(fact => fact.kind === "file.accepted")
    .map(fact => ({
      origin: "operational-event", id: fact.occurrenceDigest,
      occurredAt: exactTime(fact.occurredAt), recordedAt: null,
      monitorKeys: ["files.assets", "files.operations"],
      kind: fact.kind, source: "operation", quality: "best-effort",
      values: { ...fact.values, actorUserId: fact.actorUserId, attachmentId: fact.sourceId },
    }));
  const entries = () => [...nativeFacts(), ...operational(), ...additional];
  const record = (entry: OwnerHistoryEntry) => {
    if (entries().some(row => row.origin === entry.origin && row.id === entry.id)) throw new Error("Duplicate preview Owner history identity");
    additional.push(entry);
  };
  const recordRequestFailure: OwnerSystemMonitoring["recordRequestFailure"] = async (status, latencyMs) => {
    if (!Number.isInteger(status) || status < 500 || status > 599 || !Number.isFinite(latencyMs)) return;
    const at = exactTime(forum.now().toISOString());
    record({ origin: "system-event", id: crypto.randomUUID(), occurredAt: at, recordedAt: at,
      monitorKeys: ["system.requests"], kind: "system.requestFailed", source: "system", quality: null,
      values: { component: "browser-preview", code: String(status), latencyMs: Math.max(0, Math.min(60000, Math.round(latencyMs))) } });
  };
  function read(options: OwnerHistoryOptions = {}): OwnerHistoryPage {
    const cursor = parseOwnerHistoryCursor(options.before, options);
    const limit = options.limit ?? 25;
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error("Invalid Owner History limit");
    const from = canonicalTime(options.from), until = canonicalTime(options.until);
    const sorted = entries().filter(row =>
      (!options.area || row.monitorKeys.some(key => (OWNER_MONITORS[options.area!] as readonly string[]).includes(key)))
      && (!options.monitorKey || row.monitorKeys.includes(options.monitorKey))
      && (!options.origin || row.origin === options.origin) && (!options.kind || row.kind === options.kind)
      && (!from || row.occurredAt >= from) && (!until || row.occurredAt < until)
      && (!cursor || (compare(row.occurredAt, cursor.at) || compare(row.origin, cursor.origin) || compare(row.id, cursor.id)) < 0)
    ).sort((a, b) => historyOrder(b, a));
    const page = sorted.slice(0, limit);
    const last = page.at(-1);
    const area = options.area ?? null, monitor = options.monitorKey ?? null;
    const next = sorted.length > limit && last ? cursorText({
      v: 2, area, monitor, at: last.occurredAt, origin: last.origin, id: last.id,
      filters: { area, monitor, origin: options.origin ?? null, kind: options.kind ?? null, from, until, pageSize: limit },
    }, 2) : null;
    return { entries: page, next, coverage: (!options.area || options.area === "administration")
      && (!options.monitorKey || options.monitorKey === "administration.measures")
      && (!options.origin || options.origin === "measure-appeal-moot") && (!options.kind || options.kind === "measure.appealMoot") ? coverage() : [] };
  }
  const readTimeline: OwnerSystemMonitoring["readTimeline"] = async (options = {}) => {
    const cursor = parseOwnerTimelineCursor(options.before);
    const limit = options.limit ?? 25;
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error("Invalid Owner timeline limit");
    if (options.monitorKey && !(OWNER_MONITORS.system as readonly string[]).includes(options.monitorKey)) throw new Error("Unknown System monitor");
    const system = entries().flatMap((row): OwnerTimelineEntry[] => {
      if (row.origin === "admin-history" && !options.monitorKey) return [{ id: row.id, origin: row.origin,
        occurredAt: row.occurredAt.slice(0,23) + "Z", recordedAt: row.recordedAt ? row.recordedAt.slice(0,23) + "Z" : null,
        monitorKey: null, kind: row.kind, quality: row.quality, source: row.source, values: row.values }];
      if (row.origin !== "system-event") return [];
      const key = OWNER_MONITORS.system.find(item => row.monitorKeys.includes(item));
      if (!key || (options.monitorKey && key !== options.monitorKey)) return [];
      return [{ id: row.id, origin: row.origin, occurredAt: row.occurredAt.slice(0, 23) + "Z",
        recordedAt: row.recordedAt ? row.recordedAt.slice(0, 23) + "Z" : null, monitorKey: key,
        kind: row.kind, quality: row.quality, source: row.source, values: row.values }];
    }).filter(row => !cursor || (compare(row.occurredAt, cursor.at) || compare(row.origin, cursor.origin) || compare(row.id, cursor.id)) < 0)
      .sort((a, b) => compare(b.occurredAt, a.occurredAt) || compare(b.origin, a.origin) || compare(b.id, a.id));
    const page = system.slice(0, limit), last = page.at(-1);
    return { entries: page, next: system.length > limit && last ? [last.occurredAt, last.origin, last.id].join("~") : null };
  };
  return { entries, record, read, recordRequestFailure, readTimeline, bindNativeSources, coverage };
}
export type P2OwnerHistory = ReturnType<typeof createP2OwnerHistory>;
