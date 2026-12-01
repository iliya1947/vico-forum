import { STORAGE_SLOTS } from "../../observability/storage-observations";
import type { OwnerFilesMonitoring } from "../../../db/hyperdrive-owner-files";
import type { FileCurrentMonitor, FileValues } from "../../../db/owner-file-monitoring";
import type { P2ForumState } from "./forum-state";
import type { createP2ComplaintsState } from "./complaints-state";
import type { P2OwnerHistory } from "./owner-history";

const types = ["png", "jpeg", "gif", "webp", "pdf", "zip", "7z", "gzip", "tar", "ole", "text", "executable", "unknown", "other"] as const;
const count = (rows: readonly unknown[]) => String(rows.length);
export function createP2OwnerFiles(forum: P2ForumState, complaints: ReturnType<typeof createP2ComplaintsState>,
  history: P2OwnerHistory): OwnerFilesMonitoring {
  function snapshot() {
    const at = forum.clock().toISOString();
    const { assets, drafts, journal, published, completed } = forum.attachments.monitoring();
    const evidence = complaints.monitoring().evidence;
    const publishedIds = new Set(published.flatMap(ids => [...ids]));
    const draftIds = new Set(drafts.flatMap(row => [...row.ids]));
    const evidenceIds = new Set(evidence.map(row => row.id));
    const totalBytes = (rows: typeof assets) => String(rows.reduce((sum, row) => sum + row.byteSize, 0));
    const referenced = (id: string) => publishedIds.has(id) || draftIds.has(id) || evidenceIds.has(id);
    const monitor = (key: FileCurrentMonitor["key"], values: FileValues): FileCurrentMonitor => ({
      key, schemaVersion: 1, source: "database", quality: "measured", observedAt: at, values,
      recording: "unavailable", coverageFrom: history.entries().filter(row => row.monitorKeys.includes(key)).map(row => row.occurredAt).sort()[0] ?? null,
      lastObservedAt: null,
    });
    const assetsMonitor = monitor("files.assets", {
      assets: count(assets), assetBytes: totalBytes(assets), activeAssets: count(assets), deletingAssets: "0",
      publishedAssets: count(assets.filter(row => publishedIds.has(row.id))), draftAssets: count(assets.filter(row => draftIds.has(row.id))),
      evidenceAssets: count(assets.filter(row => evidenceIds.has(row.id))), unreferencedAssets: count(assets.filter(row => !referenced(row.id))),
      ...Object.fromEntries(types.flatMap((type, i) => {
        const selected = assets.filter(row => type === "other" ? !(types as readonly string[]).slice(0, -1).includes(row.detectedType) : row.detectedType === type);
        return [["type" + i + "activeCount", count(selected)], ["type" + i + "activeBytes", totalBytes(selected)],
          ["type" + i + "deletingCount", "0"], ["type" + i + "deletingBytes", "0"]];
      })),
    });
    const operations = monitor("files.operations", {
      uploadJournal: count(journal), uploadPreparing: count(journal.filter(row => row.etag === null)),
      uploadReady: count(journal.filter(row => row.etag !== null)), uploadClaimed: "0", oldestUploadAgeMs: null,
      draftOperationsActive: null, draftOperationsStale: null, draftRefsActive: null, draftRefsStale: null,
      retainedDraftContexts: String(drafts.length + completed), publicationReferences: String(published.reduce((sum, ids) => sum + ids.size, 0)),
      evidenceReferences: count(evidence), recordingBestEffort: true,
    });
    const cleanup = monitor("background.attachments", {
      cleanupClaims: "0", cleanupClaimsLive: "0", cleanupClaimsExpired: "0", eligibleUnreferenced: null,
      deletingReferenced: "0", oldestCleanupClaimAgeMs: null, eligibleUploadJournal: null,
      sweepCursorPresent: false, sweepClaimed: false, sweepClaimLive: false, sweepClaimExpired: false, sweepClaimAgeMs: null,
      codeAvailable: true, schedulerWired: false, schedulerEnabled: false, recordingBestEffort: true,
    });
    return { assetsMonitor, operations, cleanup };
  }
  return {
    async readCurrent() {
      const { assetsMonitor, operations } = snapshot();
      // Local bytes are not an R2 binding or a retained RPC observation.
      return { monitors: [assetsMonitor, operations], storageSamples: STORAGE_SLOTS.map(scope => ({ scope, sample: null })), bucketBound: false };
    },
    async readCleanup() { return snapshot().cleanup; },
  };
}
