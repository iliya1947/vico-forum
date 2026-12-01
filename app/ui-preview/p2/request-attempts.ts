import { RequestAttemptCollector } from "../../observability/attempt-collector.server";
import { UNKNOWN_ATTEMPT_SOURCE } from "../../observability/attempt-source";
import type { AttemptTelemetryInput, AttemptTelemetryWriter, AttemptWriteResult, AttemptSurface } from "../../../db/owner-attempt-telemetry";

/** A single request's diagnostic snapshot, never a durable Owner telemetry
 * repository. No real ingress IP is accepted or retained. */
export function createP2RequestAttempts() {
  const records: AttemptTelemetryInput[] = [];
  const gaps: Record<AttemptSurface, number> = { auth: 0, access: 0 };
  let closed = false;
  const result = (kind: "unknown" | "gap", surface: AttemptSurface, count: number): AttemptWriteResult =>
    ({ kind, slot: "preview:" + surface, epoch: "preview-request", count: String(count), saturated: false });
  const sink: AttemptTelemetryWriter & { close(): Promise<void> } = {
    async record(input) {
      if (closed) throw new Error("Preview attempt sink closed");
      records.push({ ...input, occurredAt: new Date(input.occurredAt) });
      // A local diagnostic is not a retained, attributed database pattern.
      return result("unknown", input.surface, 1);
    },
    async recordGap(input) {
      if (closed) throw new Error("Preview attempt sink closed");
      gaps[input.surface] += input.count ?? 1;
      return result("gap", input.surface, gaps[input.surface]);
    },
    async close() { closed = true; },
  };
  const collector = new RequestAttemptCollector(UNKNOWN_ATTEMPT_SOURCE, () => sink);
  return {
    collector,
    snapshot: () => ({ records: records.map(row => ({ ...row, occurredAt: new Date(row.occurredAt) })), gaps: { ...gaps } }),
    finalize: () => collector.flush(),
  };
}
