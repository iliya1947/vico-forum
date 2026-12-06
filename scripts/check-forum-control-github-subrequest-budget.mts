import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Client } from "pg";
import { createForumControlGitHubSubrequestBudget } from "../db/forum-control-github-subrequest-budget";

// Dynamic path allows the TypeScript proof to load the transport's .mjs entry.
const transportModule = await import(pathToFileURL(resolve("app/forum-control/github-inbox-transport.mjs")).href);
const { createForumGitHubInboxTransport, ForumInboxTransportUnavailable } = transportModule;

type Connection = Pick<Client, "query">;
const binding = { repositoryId: "123", repositoryOwnerId: "456", appId: "789", installationId: "234",
  botUserId: "567", inboxIssueId: "345", inboxNumber: 7, owner: "fixture-owner", repository: "fixture-inbox" };
const envelope = { version: 1, kind: "request", requestId: "10000000-0000-4000-8000-000000000001",
  ref: "10000000-0000-4000-8000-000000000002" };
const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, false, ["sign", "verify"]);
const totals = new Map<string, number>(), attempts: string[] = [];
let day = "2030-01-01", loseCommit = false, loseFetch = false, opens = 0, debits = 0, rollbacks = 0;
let tail: Promise<void> = Promise.resolve();

async function withDedicatedConnection<T>(work: (client: Connection) => Promise<T>): Promise<T> {
  opens++;
  let release: (() => void) | undefined, reserved: number | undefined, affectedDay: string | undefined;
  const query = (async (sql: string, args?: [number]) => {
    if (sql === "BEGIN") return { command: "BEGIN" };
    if (sql.startsWith("SET LOCAL")) return { command: "SET" };
    if (sql === "ROLLBACK") { rollbacks++; return { command: "ROLLBACK" }; }
    if (sql === "COMMIT") {
      if (affectedDay !== undefined && reserved !== undefined) totals.set(affectedDay, reserved);
      if (loseCommit) throw new Error("synthetic lost commit acknowledgement");
      return { command: "COMMIT" };
    }
    assert.match(sql, /insert into forum_control_github_subrequest_budget/);
    assert.match(sql, /least\(\$1::integer, 1000\)/);
    assert.match(sql, /statement_timestamp\(\) at time zone 'UTC'\)::date/);
    assert.doesNotMatch(sql, /forum_control_ingress_budget/);
    assert.equal(args?.length, 1);
    const previous = tail;
    tail = new Promise<void>(unlock => { release = unlock; });
    await previous;
    debits++;
    affectedDay = day;
    const used = (totals.get(affectedDay) ?? 0) + 1;
    if (used > args![0]) return { command: "INSERT", rowCount: 0, rows: [] };
    reserved = used;
    return { command: "INSERT", rowCount: 1, rows: [{ used }] };
  }) as Connection["query"];
  try { return await work({ query }); }
  finally { release?.(); }
}

function transport(reserveSubrequest: () => Promise<boolean>) {
  return createForumGitHubInboxTransport({ enabled: true, binding, privateKey: pair.privateKey,
    webhookSecret: "fixture-secret-not-a-service-key-123456789", reserveSubrequest,
    async fetcher(url: string) {
      const path = new URL(url).pathname;
      attempts.push(path);
      if (loseFetch) throw new Error("synthetic network timeout");
      assert.equal(path, "/app/installations/234/access_tokens");
      return Response.json({ token: "fixture-token", expires_at: new Date(Date.now() + 60_000).toISOString(),
        permissions: { issues: "write" }, repositories: [{ id: 123 }] }, { status: 201 });
    },
  });
}

const budget = createForumControlGitHubSubrequestBudget;
await assert.rejects(transport(budget({ withDedicatedConnection })).prepareRequestPublication(envelope),
  ForumInboxTransportUnavailable);
assert.equal(opens, 0);
assert.equal(attempts.length, 0);
for (const dailyLimit of [-1, 1.5, 1001, Infinity, NaN]) {
  assert.throws(() => budget({ dailyLimit, withDedicatedConnection }), TypeError);
}

const reserve = budget({ dailyLimit: 1, withDedicatedConnection });
await assert.rejects(transport(reserve).prepareRequestPublication(envelope), ForumInboxTransportUnavailable);
assert.deepEqual(attempts, ["/app/installations/234/access_tokens"]);
assert.equal(totals.get(day), 1);

day = "2030-01-02";
loseCommit = true;
const before = debits;
await assert.rejects(transport(reserve).prepareRequestPublication(envelope), ForumInboxTransportUnavailable);
assert.equal(totals.get(day), 1);
assert.equal(debits - before, 1);
assert.equal(rollbacks, 0);
assert.equal(attempts.length, 1);
loseCommit = false;
assert.equal(await reserve(), false);

day = "2030-01-03";
loseFetch = true;
await assert.rejects(transport(reserve).prepareRequestPublication(envelope), ForumInboxTransportUnavailable);
assert.equal(totals.get(day), 1);
assert.equal(attempts.length, 2);
assert.equal(await reserve(), false);

day = "2030-01-04";
const shared = budget({ dailyLimit: 2, withDedicatedConnection });
const approved = await Promise.all([shared(), shared(), shared()]);
assert.equal(approved.filter(Boolean).length, 2);
assert.equal(totals.get(day), 2);
console.log("GitHub subrequest budget verified with synthetic PostgreSQL and the native App transport.");
