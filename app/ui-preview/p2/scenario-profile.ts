import { assertP2RawBaselineIntegrity, type PreviewRawBaseline } from "./raw-baseline";
import type { P2MailScenario } from "./request-mail";

export interface P2ScenarioProfile {
  readonly empty?: boolean;
  readonly measures?: "active-and-expired";
  /** P3 owns provider navigation inside the virtual router. P2 proofs retain native envelopes. */
  readonly deferGoogleRedirect?: boolean;
  readonly mail?: P2MailScenario;
  readonly attachments?: "bucket-unavailable" | "storage-unavailable" | "delayed-upload";
  /** Representative storage outcomes, not delivery or publication receipt logic. */
  readonly publication?: "reply-notice" | "conflict";
}

/** Empty content uses the same raw identities, structure and registry.
 * Remove dependent rows together; do not fabricate per-screen empty DTOs. */
export function p2ProfileBaseline(baseline: PreviewRawBaseline, profile: P2ScenarioProfile): PreviewRawBaseline {
  if (profile.measures === "active-and-expired") {
    const at = (days: number) => new Date(baseline.referenceTime.getTime() + days * 86_400_000);
    const targetUserId = baseline.actorIds.member;
    const expiredId = "ba0869ee-a2a4-4f6a-b133-197e5ae62f3c";
    const activeId = "ba0869ee-a2a4-4f6a-b133-197e5ae62f3d";
    baseline = {
      ...baseline,
      domains: {
        ...baseline.domains,
        measures: [
          ...baseline.domains.measures,
          { id: expiredId, targetUserId, issuerId: baseline.ownerUserId, issuerAuthorityFloor: 3,
            restrictions: ["topics.create"], version: 1, createdAt: at(-4), expiresAt: at(-1),
            liftedAt: null, reason: "Synthetic expired topic restriction" },
          { id: activeId, targetUserId, issuerId: baseline.ownerUserId, issuerAuthorityFloor: 3,
            restrictions: ["profile.edit"], version: 1, createdAt: at(-3), expiresAt: null,
            liftedAt: null, reason: "Synthetic active profile restriction" },
        ],
        measureAppeals: [...baseline.domains.measureAppeals,
          { id: "7c7ad00b-3d59-4942-a3f8-0c856b065d05", measureId: expiredId,
            appellantId: targetUserId, ordinal: 1, status: "pending",
            body: "Synthetic appeal before expiry", createdAt: at(-2) }],
      },
    };
    assertP2RawBaselineIntegrity(baseline);
  }
  if (!profile.empty) return baseline;
  const empty: PreviewRawBaseline = {
    ...baseline, topics: [], posts: [], attachments: [], bookmarks: [], watches: [], mutes: [], readStates: [],
    domains: {
      ...baseline.domains, revisions: [], tags: [], notifications: [],
      complaintCases: [], complaintReports: [], complaintEvidence: [], complaintDecisions: [],
      complaintAppeals: [], complaintNotes: [], complaintActivity: [], complaintHistory: [],
      contentTranslations: [], generationStatuses: [], attachmentPayloads: [], operationalFacts: [],
    },
  };
  assertP2RawBaselineIntegrity(empty);
  return empty;
}

/** Delays the capability, not its route response. Aborted work cannot proceed
 * to a subsequent write; timer/listener lifetime is limited to the request. */
export function delayPreviewOperation(signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const cancel = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, 250);
    signal.addEventListener("abort", cancel, { once: true });
    if (signal.aborted) cancel();
  });
}
