import type { OwnerSystemMonitoring, SystemMonitorState } from "../../../db/owner-system-monitoring";
import type { OwnerSa02Monitoring } from "../../../db/hyperdrive-owner-system";
import type { Sa02CurrentMonitor } from "../../../db/owner-sa02-current";
import type { P2ForumState } from "./forum-state";
import type { P2SettingsState } from "./settings-state";
import type { P2OwnerHistory } from "./owner-history";
import type { P2AuthRuntime } from "./session-context";
import { ATTEMPT_GROUPS_PER_HOUR_PER_POOL } from "../../../db/owner-attempt-telemetry";

const count = (rows: readonly unknown[]) => String(rows.length);
export function createP2OwnerSystem(forum: P2ForumState, settings: P2SettingsState, history: P2OwnerHistory, runtime: P2AuthRuntime):
  OwnerSystemMonitoring & OwnerSa02Monitoring {
  return {
    async readSystem() {
      const failures = history.entries().filter(row => row.kind === "system.requestFailed");
      const first = failures.map(row => row.occurredAt).sort()[0] ?? null;
      const monitors: SystemMonitorState[] = [
        { key: "system.runtime", source: "application", quality: "measured",
          values: { component: "browser-preview", state: "serving", build: "preview" }, coverageFrom: null, lastObservedAt: null },
        { key: "system.dependencies", source: "database", quality: "unavailable",
          values: { component: "postgresql", state: "unavailable", version: null }, coverageFrom: null, lastObservedAt: null },
        { key: "system.requests", source: "application", quality: "measured",
          values: { component: "failed-responses-only", count: failures.length, state: "limited-coverage" },
          coverageFrom: first, lastObservedAt: null },
      ];
      return { monitors, observedAt: forum.clock().toISOString(), recording: "unavailable" };
    },
    readTimeline: history.readTimeline,
    recordRequestFailure: history.recordRequestFailure,
    async readSa02Current() {
      const now = forum.clock(), recent = now.getTime() - 86400000;
      const accounts = runtime.previewAccounts(), users = accounts, sessions = runtime.previewSessions();
      const registration = settings.readRegistration(), facts = history.entries();
      const monitor = (key: Sa02CurrentMonitor["key"], values: Sa02CurrentMonitor["values"]): Sa02CurrentMonitor => ({
        key, values, source: "database", quality: "measured",
        coverageFrom: facts.filter(row=>row.monitorKeys.includes(key)).map(row=>row.occurredAt).sort()[0] ?? null, lastObservedAt: null,
      });
      const telemetry = { attributedAttempts: null, rateLimitedAttempts: null, retainedPatterns: "0",
        unknownAttempts: null, overflowAttempts: null, gapAttempts: null, lastSeenAt: null,
        currentHourAuthenticatedUsed: null, currentHourAnonymousUsed: null, hourlyCapacityPerPool: ATTEMPT_GROUPS_PER_HOUR_PER_POOL };
      const evidence = forum.attachments.monitoring().securityEvents;
      const monitors = [
        monitor("accounts.users", { total: count(accounts), created24h: count(accounts.filter(row => row.identity.createdAt.getTime() >= recent && row.identity.createdAt <= now)),
          activeUsers: count(accounts.filter(row => row.state.status === "active")),
          deactivatedUsers: count(accounts.filter(row => row.state.status === "deactivated")),
          retentionPendingUsers: count(accounts.filter(row => row.state.status === "deactivated" && row.state.retainAtLeastUntil > now)) }),
        monitor("accounts.methods", { passwordUsers: count(users.filter(row => row.methods.includes("password"))),
          googleUsers: count(users.filter(row => row.methods.includes("google"))),
          bothUsers: count(users.filter(row => row.methods.includes("password") && row.methods.includes("google"))) }),
        monitor("accounts.sessions", { active: count(sessions.filter(row => row.expiresAt > now)), expiredRetained: count(sessions.filter(row => row.expiresAt <= now)) }),
        monitor("accounts.registration", { googleEnabled: registration.googleRegistrationEnabled,
          emailEnabled: registration.emailRegistrationEnabled, version: registration.version, updatedAt: registration.updatedAt }),
        monitor("security.auth", telemetry), monitor("security.access", telemetry),
        monitor("security.attachments", { total: count(evidence), evidence24h: count(evidence.filter(row => row.createdAt.getTime() >= recent && row.createdAt <= now)),
          lastEventAt: evidence.map(row => row.createdAt.toISOString()).sort().at(-1) ?? null }),
      ];
      return { observedAt: now.toISOString(), recording: "unavailable", monitors };
    },
    async readSa02History(options) { return history.read(options); },
  };
}
