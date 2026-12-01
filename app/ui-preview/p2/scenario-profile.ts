import { assertP2RawBaselineIntegrity, type PreviewRawBaseline } from "./raw-baseline";
import type { P2MailScenario } from "./request-mail";

export interface P2ScenarioProfile {
  readonly empty?: boolean;
  /** P3 owns provider navigation inside the virtual router. P2 proofs retain native envelopes. */
  readonly deferGoogleRedirect?: boolean;
  readonly mail?: P2MailScenario;
  readonly attachments?: "bucket-unavailable" | "storage-unavailable" | "delayed-upload";
}

/** Empty content uses the same raw identities, structure and registry.
 * Remove dependent rows together; do not fabricate per-screen empty DTOs. */
export function p2ProfileBaseline(baseline: PreviewRawBaseline, profile: P2ScenarioProfile): PreviewRawBaseline {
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
