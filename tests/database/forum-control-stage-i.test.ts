import { readFile, readdir } from "node:fs/promises";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PostgresOverviewRequests } from "../../app/forum-control/request-store.server";
import type { ForumControlOAuthConfig } from "../../app/forum-control/oauth-provider.server";
import type { ForumControlGrant } from "../../app/forum-control/delegation-admission.server";
import { forumControlScopes } from "../../app/forum-control/write-tool-contract";
import { debitControlBudget } from "../../app/forum-control/budget.server";

const url = process.env.DATABASE_URL;
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || !new URL(url).pathname.endsWith("_test")) throw new Error("Disposable loopback *_test DB required");
const schema = "forum_control_stage_i", options = "-c search_path=" + schema;
const db = new Client({ connectionString: url, options }), other = new Client({ connectionString: url, options });
const config: ForumControlOAuthConfig = { ownerUserId: "i-owner", issuer: "http://localhost/api/auth", clientId: "i-site", resource: "http://localhost/mcp", redirectUri: "http://localhost/callback", repositoryId: "123", loginPage: "http://localhost/login", consentPage: "http://localhost/consent" };
const store = new PostgresOverviewRequests(db, config), rival = new PostgresOverviewRequests(other, config);
let grant: ForumControlGrant;
beforeAll(async () => {
  await db.connect(); await other.connect();
  await db.query(`drop schema if exists ${schema} cascade; create schema ${schema}`);
  for (const file of (await readdir("drizzle")).filter(f => /^\d{4}_.+\.sql$/.test(f)).sort()) await db.query((await readFile("drizzle/" + file, "utf8")).replaceAll('"public".', '"' + schema + '".'));
  await db.query('insert into "user"(id,name,email) values($1,$1,$2)', [config.ownerUserId, "i-owner@example.invalid"]);
  await db.query("insert into oauth_client(id,client_id,redirect_uris,require_pkce) values('i-client',$1,$2,true)", [config.clientId, [config.redirectUri]]);
  await db.query("insert into oauth_resource(id,identifier,name) values('i-resource',$1,'I')", [config.resource]);
  await db.query("insert into oauth_client_resource(id,client_id,resource_id) values('i-link',$1,$2)", [config.clientId, config.resource]);
}, 60000);
beforeEach(async () => {
  const sessionId = crypto.randomUUID();
  await db.query("insert into session(id,user_id,token,expires_at,updated_at) values($1,$2,$3,now()+interval '1 hour',now())", [sessionId, config.ownerUserId, crypto.randomUUID()]);
  grant = { id: crypto.randomUUID(), userId: config.ownerUserId, sessionId, clientId: config.clientId, issuer: config.issuer, resource: config.resource, repositoryId: config.repositoryId, scopes: [forumControlScopes.read, forumControlScopes.write], revokedAt: null };
  await db.query("insert into forum_control_grant(id,user_id,session_id,client_id,issuer,resource,repository_id,scopes,created_at) values($1,$2,$3,$4,$5,$6,$7,$8,now())", [grant.id, grant.userId, sessionId, grant.clientId, grant.issuer, grant.resource, grant.repositoryId, grant.scopes]);
  await db.query("delete from forum_control_budget");
});
afterAll(async () => { await other.end(); await db.query(`drop schema if exists ${schema} cascade`); await db.end(); });
async function registered() {
  const row = await store.register({ version: 1, tool: "read_admin_overview", requestId: crypto.randomUUID(), arguments: {} }, grant);
  // Advance only the disposable delivery age, preserving its TTL.
  await db.query("update forum_control_request set created_at=created_at-interval '3 seconds' where id=$1", [row.id]);
  return row;
}
const delivery = (row: Awaited<ReturnType<typeof registered>>, commentId = "42") => ({ deliveryId: crypto.randomUUID(), commentId, envelope: { version: 1 as const, kind: "request" as const, requestId: row.id, ref: row.requestRef } });
describe("Stage I durable account ceilings and one-shot recovery", () => {
  it("serializes competing debits at the exact cap across connections and rebinding", async () => {
    const calls = await Promise.all(Array.from({ length: 20 }, (_, i) => debitControlBudget(i % 2 ? db : other, "request", 7)));
    expect(calls.filter(Boolean)).toHaveLength(7);
    expect(await debitControlBudget(db, "request", 7)).toBe(false);
    expect((await db.query("select requests,recoveries from forum_control_budget")).rows).toEqual([{ requests: 7, recoveries: 0 }]);
    expect(await debitControlBudget(other, "recovery", 1)).toBe(true);
    expect(await debitControlBudget(db, "recovery", 1)).toBe(false);
    expect(await debitControlBudget(db, "request", 0)).toBe(false);
  });
  it("reserves once before dispatch, retains a lost ACK charge, and rejects an unreserved or mismatched message", async () => {
    const row = await registered();
    expect(await store.acceptRecovery(delivery(row))).toBeNull();
    expect(await store.reserveRecovery(row.id, grant, "42", 1)).toBe(true);
    expect(await rival.reserveRecovery(row.id, grant, "42", 1)).toBe(false);
    expect(await store.acceptRecovery(delivery(row, "43"))).toBeNull();
    expect(await store.acceptRecovery({ ...delivery(row), envelope: { ...delivery(row).envelope, ref: crypto.randomUUID() } })).toBeNull();
    expect(await store.acceptRecovery(delivery(row))).not.toBeNull();
    const second = await registered(); expect(await store.reserveRecovery(second.id, grant, "44", 1)).toBe(false);
  });
  it("shares the original claim with the webhook, including an accepted row whose wake was lost", async () => {
    const row = await registered(); await store.accept(delivery(row));
    expect(await store.reserveRecovery(row.id, grant, "42", 2)).toBe(true);
    const accepted = await store.acceptRecovery(delivery(row)); expect(accepted?.acceptedAt).not.toBeNull();
    const claims = await Promise.all([store.claim(row.id), rival.claim(row.id)]);
    expect(claims.filter(Boolean)).toHaveLength(1);
    expect(await store.reserveRecovery(row.id, grant, "42", 2)).toBe(false);
    expect(await store.acceptRecovery(delivery(row))).toBeNull();
  });
  it("denies stale, revoked, already-started, foreign-grant and too-early recovery without charging", async () => {
    const early = await store.register({ version: 1, tool: "read_admin_overview", requestId: crypto.randomUUID(), arguments: {} }, grant);
    expect(await store.reserveRecovery(early.id, grant, "42", 2)).toBe(false);
    const row = await registered();
    expect(await store.reserveRecovery(row.id, { ...grant, id: crypto.randomUUID() }, "42", 2)).toBe(false);
    await db.query("update forum_control_grant set revoked_at=now() where id=$1", [grant.id]);
    await expect(store.reserveRecovery(row.id, grant, "42", 2)).rejects.toThrow();
    await db.query("update forum_control_grant set revoked_at=null where id=$1", [grant.id]);
    await db.query("update forum_control_request set expires_at=now()-interval '1 second' where id=$1", [row.id]);
    expect(await store.reserveRecovery(row.id, grant, "42", 2)).toBe(false);
    expect((await db.query("select * from forum_control_budget")).rowCount).toBe(0);
  });
});
