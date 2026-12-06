import { AccountStateUnavailableError } from "../../../db/account-state-errors";
import { OwnerProfileUnavailableError } from "../../../db/owner-profile-errors";
import { isBoundOwner } from "../../authorization/owner";
import { safeDeviceLabel } from "../../auth/session-label";
import type { OwnerUserProfileReader } from "../../../db/owner-user-profile";
import type { OwnerUserHistoryReader } from "../../../db/owner-user-history";
import { parseOwnerProfileSessionCursor } from "../../../db/owner-profile-session-cursor";
import { parseOwnerUserHistoryCursor } from "../../../db/owner-user-history";
import { OwnerAccountLifecycleForbiddenError, OwnerAccountLifecycleTargetMissingError,
  OwnerAccountLifecycleConflictError, OwnerAccountLifecycleUnavailableError,
  OwnerAccountLifecycleCommitUncertainError, validateOwnerAccountDeactivationInput,
  type OwnerAccountLifecycleCommand } from "../../../db/owner-account-lifecycle-contract";
import type { P2ForumState } from "./forum-state";
import type { P2SettingsState } from "./settings-state";
import type { P2AuthRuntime } from "./session-context";
import { exactTime, cursorText, type P2OwnerHistory } from "./owner-history";

export type P2OwnerProfileFault = "account-unavailable" | "history-unavailable"
  | "deactivation-unavailable" | "deactivation-account-state-unavailable" | "deactivation-commit-uncertain";

const cmp = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
function nextYear(at: Date): Date {
  const result = new Date(at);
  const month = result.getUTCMonth();
  result.setUTCFullYear(result.getUTCFullYear() + 1);
  if (result.getUTCMonth() !== month) result.setUTCDate(0);
  return result;
}

/** The canonical route owns the form and authorization. This adapter only
 * changes the controller-local account record and its representative event. */
export function createP2OwnerProfile(forum: P2ForumState, settings: P2SettingsState, runtime: P2AuthRuntime,
  history: P2OwnerHistory, currentActor: () => string | null, fault?: P2OwnerProfileFault):
  OwnerUserProfileReader & OwnerUserHistoryReader & OwnerAccountLifecycleCommand {
  return {
    async readTarget(query) {
      const cursor = parseOwnerProfileSessionCursor(query.before, query.targetId);
      const account = runtime.previewAccounts().find(row => row.identity.id === query.targetId);
      if (!account || account.state.status === "missing") return null;
      if (fault === "account-unavailable") throw new OwnerProfileUnavailableError();
      const now = forum.clock(), { identity, state, methods } = account;
      const all = runtime.previewSessions().filter(row => row.userId === query.targetId);
      const rows = all.filter(row => !cursor || (cmp(exactTime(row.issuedAt.toISOString()), cursor.at) || cmp(row.id, cursor.id)) < 0)
        .sort((a,b) => b.issuedAt.getTime() - a.issuedAt.getTime() || cmp(b.id, a.id));
      const page = rows.slice(0,25), last = page.at(-1);
      return {
        targetUserId: identity.id, email: identity.email, emailVerified: identity.emailVerified,
        createdAt: identity.createdAt.toISOString(), updatedAt: identity.updatedAt.toISOString(),
        linkedMethods: [...methods], hasPassword: methods.includes("password"), observedAt: now.toISOString(),
        lifecycle: state.status === "active" ? { status: "active" } : { status: "deactivated",
          deactivatedAt: state.deactivatedAt.toISOString(), deactivatedByUserId: state.deactivatedByUserId,
          retainAtLeastUntil: state.retainAtLeastUntil.toISOString() },
        sessionCounts: { active: String(all.filter(row => row.expiresAt > now).length),
          expiredRetained: String(all.filter(row => row.expiresAt <= now).length) },
        sessions: page.map(row => ({ id: row.id, createdAt: exactTime(row.issuedAt.toISOString()),
          expiresAt: exactTime(row.expiresAt.toISOString()), status: row.expiresAt > now ? "active" : "expired-retained",
          current: query.viewerUserId === query.targetId && query.currentSessionId === row.id,
          deviceLabel: safeDeviceLabel(null), recordedIp: null })),
        nextSessionsCursor: rows.length > 25 && last ? cursorText({ v: 1, resource: "profile-sessions",
          targetId: query.targetId, at: exactTime(last.issuedAt.toISOString()), id: last.id }, 1) : null,
      };
    },
    async readHistory(targetId, before) {
      const cursor = parseOwnerUserHistoryCursor(before, targetId);
      if (fault === "history-unavailable") throw new OwnerProfileUnavailableError();
      const rows = history.entries().filter(row => row.origin !== "system-event" && row.origin !== "system-observation" && row.origin !== "attempt-state"
        && [row.values.actorUserId,row.values.targetUserId,row.values.uploadedByUserId].includes(targetId)
        && (!cursor || (cmp(row.occurredAt,cursor.at) || cmp(row.origin,cursor.origin) || cmp(row.id,cursor.id)) < 0))
        .sort((a,b) => cmp(b.occurredAt,a.occurredAt) || cmp(b.origin,a.origin) || cmp(b.id,a.id));
      const entries = rows.slice(0,25), last = entries.at(-1);
      return { entries, next: rows.length > 25 && last ? cursorText({ v: 1, resource: "profile-history",
        targetId, at: last.occurredAt, origin: last.origin, id: last.id },1) : null, coverage: history.coverage(targetId) };
    },
    async deactivate(raw) {
      const input = validateOwnerAccountDeactivationInput(raw);
      if (currentActor() !== input.actorId || !isBoundOwner(input.actorId, forum.baseline.ownerUserId) || input.actorId === input.targetId) {
        throw new OwnerAccountLifecycleForbiddenError();
      }
      const target = runtime.previewAccounts().find(row => row.identity.id === input.targetId);
      if (!target || target.state.status === "missing") throw new OwnerAccountLifecycleTargetMissingError();
      const events = history.entries().filter(row => row.origin === "account-event");
      const replay = events.find(row => row.values.operationId === input.operationId && row.values.actorUserId === input.actorId);
      if (replay && replay.values.targetUserId !== input.targetId) throw new OwnerAccountLifecycleConflictError();
      if (target.state.status === "deactivated") return {
        targetUserId: input.targetId, state: "deactivated", changed: false,
        deactivatedAt: target.state.deactivatedAt.toISOString(), retainAtLeastUntil: target.state.retainAtLeastUntil.toISOString(),
        eventId: events.find(row => row.values.targetUserId === input.targetId)?.id ?? null,
      };
      if (fault === "deactivation-unavailable") throw new OwnerAccountLifecycleUnavailableError();
      if (fault === "deactivation-account-state-unavailable") throw new AccountStateUnavailableError();
      const at = forum.now(), retain = nextYear(at), eventId = crypto.randomUUID();
      runtime.setPreviewAccountState({ status: "deactivated", userId: input.targetId,
        deactivatedAt: at, deactivatedByUserId: input.actorId, retainAtLeastUntil: retain });
      settings.clearPresence(input.targetId);
      history.record({ origin: "account-event", id: eventId, occurredAt: exactTime(at.toISOString()),
        recordedAt: exactTime(at.toISOString()), monitorKeys: ["accounts.users"], kind: "account.deactivated", source: "account", quality: null,
        values: { state: "deactivated", retainAtLeastUntil: retain.toISOString(), actorUserId: input.actorId,
          targetUserId: input.targetId, entityType: "user", entityId: input.targetId, operationId: input.operationId } });
      // Represent a local commit with a lost acknowledgement, not a failed
      // mutation or durable production delivery. Reload/replay sees one event.
      if (fault === "deactivation-commit-uncertain") throw new OwnerAccountLifecycleCommitUncertainError();
      return { targetUserId: input.targetId, state: "deactivated", changed: true,
        deactivatedAt: at.toISOString(), retainAtLeastUntil: retain.toISOString(), eventId };
    },
  };
}
