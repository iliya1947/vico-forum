import { OWNER_MONITORS } from "../../../db/owner-monitor-catalog";
import { parseOwnerHistoryCursor, type OwnerHistoryEntry, type OwnerHistoryOptions, type OwnerHistoryPage } from "../../../db/owner-sa02-history";
import type { OwnerSystemMonitoring, OwnerTimelineEntry } from "../../../db/owner-system-monitoring";
import { parseOwnerTimelineCursor } from "../../../db/owner-system-monitoring";
import type { P2ForumState } from "./forum-state";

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
  const operational = (): OwnerHistoryEntry[] => forum.baseline.domains.operationalFacts
    .filter(fact => fact.kind === "file.accepted")
    .map(fact => ({
      origin: "operational-event", id: fact.occurrenceDigest,
      occurredAt: exactTime(fact.occurredAt), recordedAt: null,
      monitorKeys: ["files.assets", "files.operations"],
      kind: fact.kind, source: "operation", quality: "best-effort",
      values: { ...fact.values, actorUserId: fact.actorUserId, attachmentId: fact.sourceId },
    }));
  const entries = () => [...operational(), ...additional];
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
    return { entries: page, next };
  }
  const readTimeline: OwnerSystemMonitoring["readTimeline"] = async (options = {}) => {
    const cursor = parseOwnerTimelineCursor(options.before);
    const limit = options.limit ?? 25;
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error("Invalid Owner timeline limit");
    if (options.monitorKey && !(OWNER_MONITORS.system as readonly string[]).includes(options.monitorKey)) throw new Error("Unknown System monitor");
    const system = entries().flatMap((row): OwnerTimelineEntry[] => {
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
  return { entries, record, read, recordRequestFailure, readTimeline };
}
export type P2OwnerHistory = ReturnType<typeof createP2OwnerHistory>;
