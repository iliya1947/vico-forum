import type { Client } from "pg";
import { describe, expect, it, vi } from "vitest";
import type { ForumControlGrant } from "./delegation-admission.server";
import type { ForumControlOAuthConfig } from "./oauth-provider.server";
import { PostgresOverviewRequests } from "./request-store.server";
import { forumControlScopes } from "./write-tool-contract";

const config: ForumControlOAuthConfig = {
  ownerUserId: "local-owner", issuer: "https://vico.example.test/api/auth",
  clientId: "local-client", resource: "https://vico.example.test/mcp",
  redirectUri: "https://example.test/callback", repositoryId: "123",
  loginPage: "https://vico.example.test/login", consentPage: "https://vico.example.test/consent",
};
const grant: ForumControlGrant = {
  id: "10000000-0000-4000-8000-000000000001", userId: config.ownerUserId, sessionId: "local-session",
  clientId: config.clientId, issuer: config.issuer, resource: config.resource, repositoryId: config.repositoryId,
  scopes: [forumControlScopes.read, forumControlScopes.write], revokedAt: null,
};
const requestId = "10000000-0000-4000-8000-000000000002";
const requestRef = "10000000-0000-4000-8000-000000000003";
const delivery = { deliveryId: "10000000-0000-4000-8000-000000000004", commentId: "42",
  envelope: { version: 1, kind: "request", requestId, ref: requestRef } } as const;

function model(options: { updated: 0 | 1; accepted?: boolean; refreshedExpired?: boolean; rollbackUncertain?: boolean }) {
  const calls: string[] = [];
  let reads = 0, acceptedWrite = false, provisionalDebit = 0, committedDebits = 0;
  const row = { id: requestId, requestRef, grantId: grant.id, ownerId: grant.userId, sessionId: grant.sessionId,
    replayOf: null, tool: "read_admin_overview", commandId: null, code: null, startedAt: null, finishedAt: null,
    acceptedAt: options.accepted ? new Date(0) : null, expired: false };
  const db = { async query(sql: string, values?: unknown[]) {
    calls.push(sql);
    if (sql === "BEGIN") return { command: sql };
    if (sql === "COMMIT") { committedDebits += provisionalDebit; return { command: sql }; }
    if (sql === "ROLLBACK") {
      if (options.rollbackUncertain) return { command: "UNKNOWN" };
      provisionalDebit = 0;
      return { command: sql };
    }
    if (sql.startsWith("SET LOCAL ")) return {};
    if (sql.startsWith("select id,request_ref")) {
      reads++;
      return { rows: [{ ...row, ...(acceptedWrite ? { acceptedAt: new Date(1) } : {}),
        ...(reads > 2 && options.refreshedExpired ? { expired: true } : {}) }] };
    }
    if (sql.includes("as grace_elapsed")) return { rows: [{ recovery_reserved_at: null, grace_elapsed: true }] };
    if (sql.startsWith("select recovery_reserved_at,recovery_comment_id")) {
      return { rows: [{ recovery_reserved_at: new Date(0), recovery_comment_id: "42" }] };
    }
    if (sql.startsWith("insert into forum_control_budget")) { provisionalDebit++; return { rowCount: 1 }; }
    if (sql.startsWith("with recovery_clock as materialized")) {
      expect(sql).toContain("expires_at>recovery_clock.observed_at");
      expect(sql.match(/clock_timestamp\(\)/g)).toHaveLength(1);
      expect(values).toEqual([requestId, "42"]);
      acceptedWrite = options.updated === 1 && sql.includes("set accepted_at=");
      return { rowCount: options.updated };
    }
    throw Error("Unexpected test database statement");
  } } as unknown as Pick<Client, "query">;
  const store = new PostgresOverviewRequests(db, config);
  vi.spyOn(store as unknown as { lockedGrant: () => Promise<ForumControlGrant> }, "lockedGrant").mockResolvedValue(grant);
  return { store, calls, spent: () => committedDebits };
}

describe("Stage I recovery write deadline", () => {
  it("commits a successful reservation but rolls back a provisional debit for a zero-row reservation", async () => {
    for (const updated of [0, 1] as const) {
      const { store, calls, spent } = model({ updated });
      expect(await store.reserveRecovery(requestId, grant, "42", 1)).toBe(updated === 1);
      expect(calls.at(-1)).toBe(updated === 1 ? "COMMIT" : "ROLLBACK");
      expect(spent()).toBe(updated);
      const debit = calls.findIndex(sql => sql.startsWith("insert into forum_control_budget"));
      const write = calls.findIndex(sql => sql.includes("set recovery_reserved_at=recovery_clock.observed_at"));
      expect(debit).toBeGreaterThan(-1);
      expect(write).toBeGreaterThan(debit);
    }
  });

  it("does not convert an uncertain rollback into a known no-reservation result", async () => {
    const { store, calls } = model({ updated: 0, rollbackUncertain: true });
    await expect(store.reserveRecovery(requestId, grant, "42", 1)).rejects.toMatchObject({ code: "rollback-uncertain" });
    expect(calls.at(-1)).toBe("ROLLBACK");
  });

  it("does not return acceptance after a zero-row update or a refreshed expired reservation", async () => {
    const current = model({ updated: 1 });
    expect((await current.store.acceptRecovery(delivery))?.acceptedAt).toEqual(new Date(1));
    const notWritten = model({ updated: 0 });
    expect(await notWritten.store.acceptRecovery(delivery)).toBeNull();
    expect(notWritten.calls.some(sql => sql.includes("set accepted_at=recovery_clock.observed_at"))).toBe(true);
    const expired = model({ updated: 0, accepted: true, refreshedExpired: true });
    expect(await expired.store.acceptRecovery(delivery)).toBeNull();
    expect(expired.calls.some(sql => sql.includes("set accepted_at="))).toBe(false);
  });
});
