import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import type { Client } from "pg";
import { createForumControlWebhookScopeDiscovery } from "../app/forum-control/webhook-scope-discovery.server";

const load = createRequire(resolve("package.json"));
const { createForumControlPublicationBridge } = load("./app/forum-control/publication-proof-bridge.mjs");
const { forumControlLedgerTools, readDeliveryUncertain } = load("./db/forum-control-read-delivery.mjs");
const binding = { issuer: "https://forum.invalid/api/auth", ownerUserId: "fixture-owner", clientId: "fixture-client",
  resource: "https://relay.invalid/mcp", redirectUri: "https://chat.invalid/return", loginPage: "https://forum.invalid/login",
  consentPage: "https://forum.invalid/consent", repositoryId: "123" };
const actor = Object.freeze({ userId: binding.ownerUserId, sessionId: "fixture-session", grantId: "fixture-grant" });
const ids = Object.freeze({ requestId: "10000000-0000-4000-8000-000000000001",
  ref: "10000000-0000-4000-8000-000000000002", commentId: "456" });
const deliveryId = "10000000-0000-4000-8000-000000000003";
const world = createForumControlPublicationBridge({
  async verifyRequestWebhook(request: Request) {
    if (await request.text() !== "synthetic raw webhook") return null;
    return { deliveryId, commentId: ids.commentId,
      envelope: { version: 1, kind: "request", requestId: ids.requestId, ref: ids.ref } };
  },
  async verifyComment() { throw new Error("No external receipt lookup in discovery"); },
});
const events: string[] = [];
const clients: Client[] = [];
let clock = 1000, mode: "normal" | "empty" | "bad-scope" | "lost-commit" | "changed-row" | "revoked" = "normal";

function clientFactory(connection: string): Client {
  assert.equal(connection,"fixture-native-connection");
  let isolation: "none" | "ro" | "rw" = "none", lookups = 0;
  const query = (async (stmt: string, values?: unknown[]) => {
    events.push(stmt);
    if (stmt === "BEGIN") return { command: "BEGIN" };
    if (stmt.startsWith("SET LOCAL")) return { command: "SET" };
    if (stmt === "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY") {
      isolation = "ro"; return { command: "SET" };
    }
    if (stmt === "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ") {
      isolation = "rw"; return { command: "SET" };
    }
    if (stmt === "ROLLBACK") return { command: "ROLLBACK" };
    if (stmt === "COMMIT") {
      if (mode === "lost-commit") throw new Error("synthetic lost acknowledgement");
      return { command: "COMMIT" };
    }
    assert.notEqual(isolation,"none");
    if (isolation === "ro") {
      assert.equal(++lookups,1,"one read-only fixed metadata lookup");
      assert.match(stmt,/^select grant_id as "grantId", owner_id as "userId", session_id as "sessionId"/);
      assert.equal(stmt.includes(" for update"),false);
      assert.doesNotMatch(stmt,/\b(result|input|artifact|update|insert)\b/);
      assert.match(stmt,/expires_at>clock_timestamp\(\)/);
      assert.deepEqual(values,[ids.requestId,ids.ref,readDeliveryUncertain,forumControlLedgerTools,binding.ownerUserId]);
      if (mode === "empty") return { command:"SELECT",rowCount:0,rows:[] };
      if (mode === "bad-scope") return { command:"SELECT",rowCount:1,rows:[{...actor,userId:"other"}] };
      return { command:"SELECT",rowCount:1,rows:[actor] };
    }
    if (stmt.includes('from "user"')) {
      assert.deepEqual(values,[actor.userId]); assert.match(stmt,/for no key update/);
      return { rows:[{deactivated_at:null,deactivated_by_user_id:null,retain_at_least_until:null}] };
    }
    if (stmt.includes('from "session"')) {
      assert.deepEqual(values,[actor.sessionId,actor.userId]); assert.match(stmt,/for update/);
      return { rows:[{id:actor.sessionId}] };
    }
    if (stmt.includes("from forum_control_grant")) {
      assert.deepEqual(values,[actor.grantId]); assert.match(stmt,/for update/);
      return { rows:[{...actor,id:actor.grantId,clientId:binding.clientId,issuer:binding.issuer,resource:binding.resource,
        repositoryId:binding.repositoryId,scopes:["forum.control.read"],revokedAt:mode==="revoked"?new Date():null}] };
    }
    if (stmt.includes("from oauth_client ")) {
      assert.deepEqual(values,[binding.clientId,binding.resource,binding.redirectUri]); assert.match(stmt,/for share of c,l,r/);
      return { rows:[{client_id:binding.clientId}] };
    }
    assert.match(stmt,/^select id from forum_control_request/);
    assert.match(stmt,/expires_at>clock_timestamp\(\) for update$/);
    assert.deepEqual(values,[ids.requestId,ids.ref,readDeliveryUncertain,forumControlLedgerTools,
      binding.ownerUserId,actor.grantId,actor.sessionId]);
    return mode === "changed-row" ? { command:"SELECT",rowCount:0,rows:[] } :
      { command:"SELECT",rowCount:1,rows:[{id:ids.requestId}] };
  }) as Client["query"];
  const db = { query, async connect(){ events.push("connect"); }, async end(){ events.push("end"); } } as unknown as Client;
  clients.push(db);
  return db;
}

async function main() {
  assert.equal(createForumControlWebhookScopeDiscovery({ createClient:clientFactory }),null);
  const resolver = createForumControlWebhookScopeDiscovery({ enabled:true, binding, siteOrigin:"https://forum.invalid",
    connectionString:"fixture-native-connection", createClient:clientFactory, now:()=>clock,
    async verifyPublication(proof,evidence) { events.push("proof"); return world.verifyPublication(proof,evidence); } });
  assert.ok(resolver);
  const webhook = await world.fromRequestWebhook(new Request("https://forum.invalid/api/forum-control/webhook",
    { method:"POST",body:"synthetic raw webhook" }));
  assert.ok(webhook);
  assert.equal(await resolver.discover({...ids,sessionId:"caller-session"},webhook.evidence),null);
  assert.equal(await resolver.discover(ids,{}),null);
  const forged = Object.freeze(Object.create(null));
  assert.equal(await resolver.discover(ids,forged),null);
  assert.equal(await resolver.discover({...ids,ref:deliveryId},webhook.evidence),null);
  assert.equal(clients.length,0);
  assert.deepEqual(events,["proof","proof"]);
  events.length = 0;
  const scoped = await resolver.discover(webhook.publication,webhook.evidence);
  assert.ok(scoped);
  assert.deepEqual(scoped.scope,actor);
  assert.deepEqual(scoped.publication,ids);
  assert.equal(scoped.evidence,webhook.evidence);
  assert.equal("artifact" in scoped,false);
  assert.equal("result" in scoped,false);
  assert.deepEqual(events.slice(0,2),["proof","connect"]);
  assert.deepEqual(events.slice(-2),["COMMIT","end"]);
  const discoveredBy = clients[0];
  await scoped.transact(async db=>{
    assert.notEqual(db,discoveredBy);
    assert.equal(await scoped.lockForClaim(db,{...actor,sessionId:"switched"}),null);
    assert.deepEqual(await scoped.lockForClaim(db,actor),actor);
    assert.equal(await scoped.lockForClaim(db,actor),null);
    assert.ok(events.at(-1)?.endsWith("for update"));
  });
  const becomingStale = await resolver.discover(ids,webhook.evidence);
  assert.ok(becomingStale);
  mode = "changed-row";
  assert.equal(await becomingStale.transact(db=>becomingStale.lockForClaim(db,actor)),null);
  mode = "normal";
  const expiring = await resolver.discover(ids,webhook.evidence);
  assert.ok(expiring);
  clock += 15_001;
  assert.equal(await expiring.transact(db=>expiring.lockForClaim(db,actor)),null);
  mode = "empty";
  assert.equal(await resolver.discover(ids,webhook.evidence),null);
  mode = "bad-scope";
  assert.equal(await resolver.discover(ids,webhook.evidence),null);
  mode = "lost-commit";
  assert.equal(await resolver.discover(ids,webhook.evidence),null);
  assert.deepEqual(events.slice(-2),["COMMIT","end"]);
  mode = "normal";
  const revoking = await resolver.discover(ids,webhook.evidence);
  assert.ok(revoking);
  mode = "revoked";
  await assert.rejects(revoking.transact(db=>revoking.lockForClaim(db,actor)));
  assert.deepEqual(events.slice(-2),["ROLLBACK","end"]);
  console.log("Native webhook discovery verified: proof before read-only lookup, exact opaque metadata and original-grant claim recheck; synthetic PostgreSQL only.");
}

void main().catch(error=>{ console.error(error); process.exitCode=1; });
