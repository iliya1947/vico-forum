import {
  USER_MEASURE_ADMIN_PERMISSION_FAMILIES, USER_MEASURE_ADMIN_RESTRICTIONS,
  type UserMeasureAdminRestrictionId,
} from "../../admin/user-measure-restrictions";
import { assertP2RawBaselineIntegrity, type PreviewRawBaseline } from "./raw-baseline";
import type { P2MailScenario } from "./request-mail";

import { withP2PersonalPagination } from "./personal-pagination-fixture";

export interface P2ScenarioProfile {
  readonly personalPagination?: boolean;
  readonly empty?: boolean;
  readonly measures?: "active-and-expired";
  readonly adminRestriction?: UserMeasureAdminRestrictionId;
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
  if (profile.adminRestriction) {
    const family = profile.adminRestriction;
    const permissions = USER_MEASURE_ADMIN_PERMISSION_FAMILIES[family];
    const familyIndex = USER_MEASURE_ADMIN_RESTRICTIONS.indexOf(family);
    const createdAt = new Date(baseline.referenceTime.getTime() - 86_400_000);
    const activeRestrictions = (["moderator", "admin"] as const).flatMap((actor, actorIndex) => {
      const targetUserId = baseline.actorIds[actor];
      const assignment = baseline.assignments.find(row => row.userId === targetUserId);
      const role = baseline.roles.find(row => row.id === assignment?.roleId);
      // Only represent a restriction when there is an existing permission to
      // suppress. Do not add grants or override an existing denial.
      const hasAffectedPermission = permissions.some(permission => {
        const effect = baseline.overrides.find(row => row.userId === targetUserId
          && row.permission === permission)?.effect;
        return effect === "allow" || (effect !== "deny" && role?.grants.includes(permission));
      });
      return hasAffectedPermission ? [{
        id: "ba0869ee-a2a4-4f6a-b133-197e5ae62f4" + (familyIndex * 2 + actorIndex),
        targetUserId, issuerId: baseline.ownerUserId, issuerAuthorityFloor: 3 as const,
        restrictions: [family], version: 1, createdAt, expiresAt: null, liftedAt: null,
        reason: "Synthetic active administrative restriction: " + family,
      }] : [];
    });
    baseline = {
      ...baseline, domains: {
        ...baseline.domains, measures: [...baseline.domains.measures, ...activeRestrictions],
      },
    };
    assertP2RawBaselineIntegrity(baseline);
  }
  if (profile.personalPagination) baseline = withP2PersonalPagination(baseline);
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
