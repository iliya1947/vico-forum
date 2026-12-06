import * as postgres from "../../db/postgres-deadlines";
import { createOverviewIngress } from "./overview-ingress.server";
import { Client } from "pg";
import { topicFlagWriteTools } from "./pin-command.server";
import { writeToolNames } from "./write-tool-contract";
import { readToolNames } from "./read-tool-contract";
import { connectedReadDescriptors } from "./task-tool-contract";
import { describe, expect, it, vi } from "vitest";
import { createActionsRecoveryVerifier, actionsIssuer, type ActionsRecoveryBinding } from "./recovery.server";
import { createGitHubInboxClient, type GitHubInboxBinding } from "./github-transport.server";
import { controlBudgetLimit, debitControlBudget } from "./budget.server";

const inbox: GitHubInboxBinding = { repositoryId: "123", repositoryOwnerId: "456", appId: "789", installationId: "234", botUserId: "567",
  inboxIssueId: "345", inboxNumber: 7, owner: "local-owner", repository: "private-inbox" };
const binding: ActionsRecoveryBinding = { ref: "refs/heads/main", sha: "a".repeat(40) };
const audience = "https://vico.example.test/api/forum-control/actions";
const encode = (value: Uint8Array) => btoa(String.fromCharCode(...value)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
async function fixture() {
  const keys = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["sign", "verify"]);
  const jwk = { ...await crypto.subtle.exportKey("jwk", keys.publicKey), kid: "local-key", use: "sig", alg: "RS256" };
  const now = Math.floor(Date.now() / 1000);
  const claims = { iss: actionsIssuer, aud: audience, sub: "repo:local-owner/private-inbox:ref:refs/heads/main", repository: "local-owner/private-inbox",
    repository_id: "123", repository_owner_id: "456", repository_visibility: "private", ref: binding.ref, sha: binding.sha, workflow_sha: binding.sha,
    workflow_ref: "local-owner/private-inbox/.github/workflows/forum-control-recovery.yml@" + binding.ref,
    event_name: "workflow_dispatch", runner_environment: "github-hosted", run_attempt: "1", run_id: "1234", jti: crypto.randomUUID(), iat: now, nbf: now - 1, exp: now + 300 };
  async function request(change: Record<string, unknown> = {}, header: Record<string, unknown> = {}) {
    const json = (value: unknown) => encode(new TextEncoder().encode(JSON.stringify(value)));
    const message = json({ alg: "RS256", typ: "JWT", kid: "local-key", ...header }) + "." + json({ ...claims, ...change });
    const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(message));
    return new Request(audience, { method: "POST", headers: { Authorization: "Bearer " + message + "." + encode(new Uint8Array(signature)) } });
  }
  return { request, keys, jwk };
}
describe("Stage I closed Actions reserve and budget contract", () => {
  it("keeps the complete accepted read/inspection/write surface closed, without a model-facing recovery executor", () => {
    expect([...topicFlagWriteTools].sort()).toEqual([...writeToolNames].sort());
    expect(topicFlagWriteTools).toHaveLength(43);
    const names = connectedReadDescriptors.map(t => t.name);
    expect(new Set(names).size).toBe(names.length);
    for (const tool of readToolNames) expect(names).toContain(tool);
    for (const tool of writeToolNames) expect(names).toContain("inspect_" + tool);
    expect(names).not.toContain("execute"); expect(names).not.toContain("recover_request_delivery");
  });
  it("verifies an actual signature and every immutable workflow/account boundary with a fixed JWKS origin", async () => {
    const f = await fixture(), calls: string[] = [];
    const verify = createActionsRecoveryVerifier(inbox, binding, audience, async input => {
      calls.push(String(input)); return Response.json({ keys: [f.jwk] });
    });
    expect(await verify(await f.request())).toBe(true);
    expect(calls).toEqual([actionsIssuer + "/.well-known/jwks"]);
    for (const changed of [{ repository_id: "999" }, { repository_owner_id: "999" }, { repository_visibility: "public" }, { repository: "other/repo" },
      { aud: "other" }, { iss: "https://evil.invalid" }, { ref: "refs/heads/other" }, { sha: "b".repeat(40) }, { workflow_sha: "b".repeat(40) },
      { workflow_ref: "other" }, { event_name: "pull_request" }, { runner_environment: "self-hosted" }, { run_attempt: "2" },
      { iat: 0 }, { nbf: 9999999999 }, { exp: 0 }, { exp: 9999999999 }]) expect(await verify(await f.request(changed))).toBe(false);
    expect(calls).toHaveLength(1);
    expect(await verify(await f.request({}, { alg: "none" }))).toBe(false);
    expect(await verify(await f.request({}, { jku: "https://evil.invalid" }))).toBe(false);
    const signed = await f.request(), auth = signed.headers.get("Authorization")!;
    const split = auth.split("."); split[2] = (split[2].startsWith("A") ? "B" : "A") + split[2].slice(1);
    expect(await verify(new Request(audience, { headers: { Authorization: split.join(".") } }))).toBe(false);
    const cookies = await f.request(); cookies.headers.set("Cookie", "session=not-authority"); expect(await verify(cookies)).toBe(false);
  });
  it("fails closed for wrong/duplicate keys, redirects and unavailable JWKS", async () => {
    const f = await fixture();
    for (const response of [() => Response.json({ keys: [] }), () => Response.json({ keys: [f.jwk, f.jwk] }),
      () => Response.json({ keys: [{ ...f.jwk, kid: "other" }] }), () => Response.json({ keys: [{ ...f.jwk, key_ops: ["sign"] }] }),
      () => new Response(null, { status: 302, headers: { Location: "https://evil.invalid" } }),
      () => new Response(null, { status: 503 })]) {
      expect(await createActionsRecoveryVerifier(inbox, binding, audience, async () => response())(await f.request())).toBe(false);
    }
  });
  it("requests extra Actions authority only for an explicitly configured reserve, and dispatches only an opaque comment ID", async () => {
    const f = await fixture(), bodies: object[] = [];
    const fetcher: typeof fetch = async (input, init) => {
      const url = new URL(String(input)); expect(url.origin).toBe("https://api.github.com");
      if (url.pathname.endsWith("/access_tokens")) {
        const body = JSON.parse(String(init?.body)); bodies.push(body);
        return Response.json({ token: "local-token", expires_at: new Date(Date.now() + 3600000).toISOString(), permissions: body.permissions, repositories: [{ id: 123 }] }, { status: 201 });
      }
      if (url.pathname.endsWith("/dispatches")) { bodies.push(JSON.parse(String(init?.body))); return Response.json({ workflow_run_id: 1234, run_url: "https://api.github.com/repos/local-owner/private-inbox/actions/runs/1234", html_url: "https://github.com/local-owner/private-inbox/actions/runs/1234" }); }
      return Response.json(url.pathname.endsWith("/issues/7") ? { id: 345, number: 7, state: "open" } : { id: 123, private: true, visibility: "private", owner: { id: 456 } });
    };
    const disabled = createGitHubInboxClient(inbox, f.keys.privateKey, fetcher);
    expect(disabled.dispatchRecovery).toBeUndefined();
    const enabled = createGitHubInboxClient(inbox, f.keys.privateKey, fetcher, binding);
    await enabled.dispatchRecovery!("444");
    expect(bodies).toEqual([{ repository_ids: [123], permissions: { issues: "write", actions: "write" } }, { ref: "main", inputs: { comment_id: "444" } }]);
    await expect(enabled.dispatchRecovery!("444\n")).rejects.toThrow();
    expect(bodies).toHaveLength(2);
  });
  it("short-circuits the real zero-budget ingress before database, OAuth, GitHub or JWKS work", async () => {
    const unexpected = () => { throw new Error("zero-budget ingress must not perform IO"); };
    const client = vi.spyOn(postgres, "createWebClient").mockImplementation(unexpected);
    const pool = vi.spyOn(postgres, "createWebPool").mockImplementation(unexpected);
    const auth = { getSession: vi.fn(unexpected), handle: vi.fn(unexpected) };
    const github = { publish: vi.fn(unexpected), find: vi.fn(unexpected), verify: vi.fn(unexpected), dispatchRecovery: vi.fn(unexpected) };
    const jwksFetch = vi.fn(unexpected);
    const transportDiagnosticSink = vi.fn();
    try {
      const origin = "https://vico.example.test";
      const ingress = createOverviewIngress({ origin, connectionString: "postgres://localhost/unused", inbox, auth, github,
        webhookSecret: "local-secret", clientSecret: "local-client-secret", requestLimitPerDay: 0, transportDiagnosticSink,
        recovery: { binding, limitPerDay: 1, jwksFetch },
        oauth: { ownerUserId: "owner", issuer: origin + "/api/auth", clientId: "site", resource: origin + "/mcp",
          redirectUri: origin + "/callback", repositoryId: inbox.repositoryId, loginPage: origin + "/login", consentPage: origin + "/consent" } });
      for (const route of ["request", "status", "webhook", "recover", "actions"]) {
        const response = await ingress(new Request(origin + "/api/forum-control/" + route, { method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer unused" }, body: "{}" }));
        expect(response.status).toBe(429);
      }
      for (const spy of [client, pool, auth.getSession, auth.handle, ...Object.values(github), jwksFetch]) expect(spy).not.toHaveBeenCalled();
      expect(transportDiagnosticSink.mock.calls.map(([event]) => event.phase)).toEqual(["request", "status", "webhook", "recover", "actions"]);
      for (const [event] of transportDiagnosticSink.mock.calls) {
        expect(event).toEqual({ phase: event.phase, code: "budget-refused", durationMs: expect.any(Number), correlation: expect.any(String) });
        expect(JSON.stringify(event)).not.toContain("Bearer unused");
      }
    } finally { client.mockRestore(); pool.mockRestore(); }
  });
  it("rejects invalid budgets and a zero ceiling without any storage operation", async () => {
    for (const value of [-1, 0.5, NaN, Infinity, 10001]) expect(() => controlBudgetLimit(value, 10000)).toThrow();
    const db = new Client({ connectionString: "postgres://localhost/unused" });
    const query = vi.spyOn(db, "query").mockImplementation(() => { throw new Error("must not query"); });
    try { expect(await debitControlBudget(db, "request", 0)).toBe(false); expect(query).not.toHaveBeenCalled(); }
    finally { query.mockRestore(); }
  });
});
