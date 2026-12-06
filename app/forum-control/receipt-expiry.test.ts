import type { Client } from "pg";
import { describe, expect, it, vi } from "vitest";
import * as authorization from "../../db/authorization-repository";
import { ForumControlDenied, type ForumControlGrant, type ForumControlScope } from "./delegation-admission.server";
import type { ForumControlOAuthConfig } from "./oauth-provider.server";
import { PostgresOverviewRequests, type OverviewRequestRow } from "./request-store.server";
import { forumControlScopes } from "./write-tool-contract";

const config: ForumControlOAuthConfig = { ownerUserId: "local-owner", issuer: "https://vico.example.test/api/auth",
  clientId: "local-client", resource: "https://vico.example.test/mcp", redirectUri: "https://example.test/callback",
  repositoryId: "123", loginPage: "https://vico.example.test/login", consentPage: "https://vico.example.test/consent" };
const grant: ForumControlGrant = { id: "local-grant", userId: config.ownerUserId, sessionId: "local-session",
  clientId: config.clientId, issuer: config.issuer, resource: config.resource, repositoryId: config.repositoryId,
  scopes: [forumControlScopes.read, forumControlScopes.write], revokedAt: null };
const alias = "10000000-0000-4000-8000-000000000001";
const row: OverviewRequestRow = {
  id: "10000000-0000-4000-8000-000000000002", taskId: "10000000-0000-4000-8000-000000000003",
  commandId: "10000000-0000-4000-8000-000000000004", requestRef: "private-request-ref", receiptRef: "private-receipt-ref",
  grantId: grant.id, ownerId: grant.userId, sessionId: grant.sessionId, digest: "private-digest", tool: "resolve_help_signal",
  code: "private-old-code", outcome: "committed", createdAt: new Date(0), expiresAt: new Date(1),
  acceptedAt: new Date(0), startedAt: new Date(0), attempt: 1, finishedAt: new Date(0),
  requestCommentId: "41", receiptCommentId: "42", targetIndex: 0, stepIndex: 0,
  manifestDigest: "private-manifest", taskMode: "single", replayOf: null, expired: true, receiptExpired: true,
};

type LockedLookup = (id: string, expected: ForumControlGrant,
  work: (locked: OverviewRequestRow, current: ForumControlGrant) => Promise<unknown>,
  allowReboundWrite?: boolean, scope?: ForumControlScope) => Promise<unknown>;
function fixture(locked: OverviewRequestRow | null, active = grant) {
  const query = vi.fn(() => { throw new Error("Receipt payload must not be queried"); });
  const store = new PostgresOverviewRequests({ query } as unknown as Pick<Client, "query">, config);
  const lookup = vi.spyOn(store as unknown as { withStatusRequest: LockedLookup }, "withStatusRequest")
    .mockImplementation(async (_id, _grant, work) => locked ? work(locked, active) : null);
  return { store, query, lookup };
}

describe("expired receipt observation", () => {
  it("returns canonical identity for authorized retained expiry without exposing the old result", async () => {
    const { store, query, lookup } = fixture(row);
    expect(await store.inspectForReply(alias, grant, false, forumControlScopes.write)).toEqual({
      kind: "receipt-expired", identity: { id: row.id, taskId: row.taskId, commandId: row.commandId, tool: row.tool },
    });
    expect(lookup).toHaveBeenCalledWith(alias, grant, expect.any(Function), false, forumControlScopes.write);
    expect(await store.inspect(alias, grant)).toBeNull();
    expect(query).not.toHaveBeenCalled();
  });

  it("does not identify purged, unfinished, or cross-binding expired commands", async () => {
    for (const sample of [fixture(null), fixture({ ...row, finishedAt: null }), fixture(row, { ...grant, id: "new-grant" })]) {
      expect(await sample.store.inspectForReply(alias, grant, true)).toBeNull();
      expect(sample.query).not.toHaveBeenCalled();
    }
  });

  it("preserves denial instead of presenting expired evidence without current permission", async () => {
    const permission = vi.spyOn(authorization, "effectivePermission").mockResolvedValue(false);
    try {
      const { store, lookup, query } = fixture({ ...row, tool: "pin_topic" });
      await expect(store.inspectForReply(alias, grant)).rejects.toBeInstanceOf(ForumControlDenied);
      expect(permission).toHaveBeenCalledWith(expect.anything(), grant.userId, "forum.topic.pin", config.ownerUserId);
      lookup.mockRejectedValueOnce(new ForumControlDenied());
      await expect(store.inspectForReply(alias, grant)).rejects.toBeInstanceOf(ForumControlDenied);
      expect(query).not.toHaveBeenCalled();
    } finally { permission.mockRestore(); }
  });
});
