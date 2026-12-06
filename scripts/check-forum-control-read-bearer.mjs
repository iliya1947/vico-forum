// Local evidence only; synthetic AuthRuntime and PostgreSQL responses.
// Usage: node scripts/check-forum-control-read-bearer.mjs OAUTH_OVERLAY_ROOT TYPESCRIPT_ENTRY
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

const [project, tsFile] = process.argv.slice(2);
assert.ok(project && tsFile);
const require = createRequire(import.meta.url), ts = require(resolve(tsFile));
const candidate = new URL("../app/forum-control/read-bearer-admission.server.ts", import.meta.url);
class AccountMissingError extends Error {}
class AccountInactiveError extends Error {}
async function accountCheck(db, user) {
  const result = await db.query("fixture-native-account-check", [user]);
  if (!result.rows.length) throw new AccountMissingError();
  if (result.rows[0].inactive) throw new AccountInactiveError();
}
const dependencies = Object.freeze({
  "../../db/account-state": { AccountMissingError, AccountInactiveError,
    assertActiveAccount: accountCheck, assertActiveAccountForMutation: accountCheck },
  "../../db/postgres-deadlines": {
    createWebClient() { assert.fail("The focused proof must not create a live connection"); },
    bestEffortDiscardClient(db) { void db.end(); },
  },
  "./catalog": { PERMISSION_CATALOG: [] },
});
const cache = new Map();
function load(path, candidateFile = false) {
  const key = path instanceof URL ? path.href : path;
  if (cache.has(key)) return cache.get(key).exports;
  const mod = { exports: {} };
  cache.set(key, mod);
  const js = ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, strict: true,
  } }).outputText;
  const pick = name => {
    if (Object.hasOwn(dependencies, name)) return dependencies[name];
    if (name.startsWith("node:")) return require(name);
    assert.ok(name.startsWith("."), "Only declared injected native dependencies are allowed: " + name);
    const from = candidateFile ? resolve(project, "app/forum-control") : dirname(path);
    return load(resolve(from, name + ".ts"));
  };
  new Function("require", "module", "exports", js)(pick, mod, mod.exports);
  return mod.exports;
}
const { createNativeForumControlReadBearer, ForumControlBearerUnavailable } = load(candidate, true);

const origin = "https://forum.synthetic.invalid";
const providerToken = "synthetic_bearer_token-0";
const secret = "synthetic-never-a-provisioned-secret";
const digest = createHash("sha256").update(providerToken).digest("hex");
const binding = {
  issuer: origin + "/api/auth", clientId: "synthetic-client", ownerUserId: "synthetic-owner",
  resource: "https://mcp.synthetic.invalid/mcp", redirectUri: "https://host.synthetic.invalid/callback",
  repositoryId: "123456789",
};
const grant = Object.freeze({ id: "synthetic-grant", userId: binding.ownerUserId, sessionId: "original-native-session",
  clientId: binding.clientId, issuer: binding.issuer, resource: binding.resource, repositoryId: binding.repositoryId,
  scopes: ["forum.control.read", "offline_access"], revokedAt: null, rawInternal: "never-disclose" });
const claims = () => ({ active: true, token_type: "Bearer", aud: binding.resource, iss: binding.issuer,
  client_id: binding.clientId, sub: binding.ownerUserId, sid: grant.sessionId, scope: "forum.control.read",
  exp: Math.floor(Date.now() / 1000) + 300, email: "never-disclose@invalid" });
let state = "normal", calls = 0, connections = 0, ends = 0, commits = 0, rollbacks = 0, cancelled = false;
let operations = [];
let changeClaim = {};
const auth = {
  forumControl: { async revokeGrant() { assert.fail("Read admission cannot revoke"); } },
  async handle(req) {
    ++calls;
    assert.equal(req.url, binding.issuer + "/oauth2/introspect");
    assert.equal(req.method, "POST");
    assert.equal(req.redirect, "error");
    assert.equal(req.headers.get("Cache-Control"), "no-store");
    assert.equal(req.headers.has("Referer"), false);
    for (const header of ["cookie", "authorization", "origin", "x-actor", "x-correlation-id", "x-forwarded-host"]) {
      assert.equal(req.headers.has(header), false, header);
    }
    assert.equal(req.headers.get("Content-Type")?.split(";")[0], "application/x-www-form-urlencoded");
    const form = await req.formData();
    assert.deepEqual([...form], [
      ["client_id", binding.clientId], ["client_secret", secret], ["token", providerToken], ["token_type_hint", "access_token"],
    ]);
    switch (state) {
      case "provider-inactive": return Response.json({ active: false });
      case "provider-401": return new Response("redact:" + secret, { status: 401 });
      case "provider-503": return new Response("redact:" + secret, { status: 503 });
      case "provider-redirect": return Response.redirect("https://elsewhere.invalid", 307);
      case "provider-poisoned-url": {
        const value = Response.json(claims());
        Object.defineProperty(value, "url", { value: "https://elsewhere.invalid" });
        return value;
      }
      case "provider-cookie": return Response.json(claims(), { headers: { "Set-Cookie": "session=reject" } });
      case "provider-wrong-type": return new Response(JSON.stringify(claims()), { headers: { "Content-Type": "text/plain" } });
      case "provider-invalid-json": return new Response("{", { headers: { "Content-Type": "application/json" } });
      case "provider-surrogate-duplicates": return new Response('{"active":false,"\\u0061ctive":true}', {
        headers: { "Content-Type": "application/json" },
      });
      case "provider-bad-utf8": return new Response(Uint8Array.of(255), { headers: { "Content-Type": "application/json" } });
      case "provider-bad-claim-depth": return Response.json({ active: true, deep: Array.from({ length: 34 }).reduce(v => [v], null) });
      case "provider-bad-shape": return Response.json([]);
      case "provider-no-active": return Response.json({ foo: true });
      case "provider-stream-overflow": return new Response(" ".repeat(16385), { headers: { "Content-Type": "application/json" } });
      case "provider-declared-overflow": return Response.json(claims(), { headers: { "Content-Length": "16385" } });
      case "provider-stall-body": return new Response(new ReadableStream({ start() {}, cancel() { cancelled = true; } }),
        { headers: { "Content-Type": "application/json" } });
      case "provider-late-response":
        await new Promise(done => setTimeout(done, 25));
        assert.equal(req.signal.aborted, true);
        return Response.json(claims());
      case "provider-error": throw new Error(secret);
      default: return Response.json({ ...claims(), ...changeClaim });
    }
  },
};
function createClient(connection) {
  assert.equal(connection, "synthetic-connection-only");
  ++connections;
  let open = false, attached = false, ownerLocked = false, sessionLocked = false, grantLocked = false, registryLocked = false;
  let reads = 0;
  return {
    async connect() {
      if (state === "connect-error") throw new Error(secret);
      attached = true;
    },
    async end() { ++ends; },
    async query(sql, args) {
      assert.equal(attached, true);
      if (sql === "BEGIN") { assert.equal(open, false); open = true; operations.push("begin"); return { command: "BEGIN" }; }
      if (sql === "COMMIT") {
        assert.equal(open, true);
        ++commits; operations.push("commit");
        if (state === "commit-unknown") throw new Error(secret);
        open = false; return { command: "COMMIT" };
      }
      if (sql === "ROLLBACK") { open = false; ++rollbacks; operations.push("rollback"); return { command: "ROLLBACK" }; }
      assert.equal(open, true, "All persisted admission reads must be on this owned client");
      if (sql.startsWith("SET LOCAL ")) return { command: "SET" };
      assert.ok(!JSON.stringify(args).includes(providerToken) && !JSON.stringify(args).includes(secret));
      if (sql === 'select id from "user" where id=$1 for no key update') {
        assert.deepEqual(args, [binding.ownerUserId]); ownerLocked = true; operations.push("owner-lock");
        if (state === "lock-error") throw new Error(secret);
        return { rows: state === "owner-missing" ? [] : [{ id: binding.ownerUserId }] };
      }
      assert.equal(ownerLocked, true);
      if (sql.startsWith("select authorization_code_id as grant_id")) {
        assert.deepEqual(args, [digest, binding.clientId]);
        assert.match(sql, /revoked is null and expires_at > timezone\('UTC',clock_timestamp\(\)\)/u);
        ++reads;
        operations.push("token-" + reads);
        if (reads > 1) assert.ok(sessionLocked && grantLocked && registryLocked, "Do not release after a stale token check");
        if (state === "token-inactive" || (state === "token-raced" && reads === 2)) return { rows: [] };
        return { rows: [{ grant_id: reads === 2 && state === "token-changed" ? "not-the-original" : grant.id }] };
      }
      if (sql.includes("from forum_control_grant")) {
        const locked = sql.endsWith(" for update");
        if (locked) { assert.ok(sessionLocked); grantLocked = true; operations.push("grant-lock"); }
        if (state === "grant-missing") return { rows: [] };
        if (state === "grant-raced" && locked) return { rows: [{ ...grant, revokedAt: new Date() }] };
        if (state === "grant-repo-changed") return { rows: [{ ...grant, repositoryId: "999" }] };
        if (state === "grant-session-changed") return { rows: [{ ...grant, sessionId: "newer" }] };
        if (state === "grant-write-scope") return { rows: [{ ...grant, scopes: ["forum.control.write"] }] };
        if (state === "token-changed" && args[0] !== grant.id) return { rows: [{ ...grant, id: args[0] }] };
        return { rows: [{ ...grant }] };
      }
      if (sql.includes("from oauth_client c join oauth_client_resource")) {
        assert.deepEqual(args, [binding.clientId, binding.resource, binding.redirectUri]);
        if (sql.endsWith(" for share of c,l,r")) {
          assert.ok(grantLocked);
          registryLocked = true; operations.push("registry-lock");
        }
        return { rows: state === "registration-disabled" ? [] : [{ client_id: binding.clientId }] };
      }
      if (sql === "fixture-native-account-check") {
        assert.deepEqual(args, [binding.ownerUserId]); return { rows: [{ inactive: state === "owner-inactive" }] };
      }
      if (sql.startsWith('select id from "session"')) {
        assert.deepEqual(args, [grant.sessionId, binding.ownerUserId]);
        assert.match(sql, /expires_at > timezone\('UTC', clock_timestamp\(\)\)/u);
        if (sql.endsWith(" for update")) { sessionLocked = true; operations.push("session-lock"); }
        return { rows: state === "session-expired" ? [] : [{ id: grant.sessionId }] };
      }
      assert.fail("Unexpected query: " + sql);
    },
  };
}

const options = { origin, binding, clientSecret: secret, auth, connectionString: "synthetic-connection-only", createClient };
const admit = createNativeForumControlReadBearer(options);
const request = (route = "request", opts = {}) => new Request(
  opts.url ?? origin + "/api/forum-control/" + route, {
    method: opts.method ?? "POST",
    headers: { authorization: "Bearer " + providerToken, origin: "https://untrusted.invalid", "x-actor": "invented",
      "x-correlation-id": "invented", "x-forwarded-host": "invented.invalid", ...opts.headers },
    ...(opts.method === "GET" ? {} : { body: JSON.stringify({ ownerUserId: "invented", grantId: "invented" }) }),
  });
for (const config of [{ origin: origin + "/" }, { origin: "http://forum.synthetic.invalid" },
  { binding: { ...binding, issuer: "https://elsewhere.invalid/api/auth" } },
  { binding: { ...binding, resource: "https://mcp.synthetic.invalid/mcp?untrusted=1" } },
  { clientSecret: undefined }, { clientSecret: " secret" }, { auth: { handle: auth.handle } },
  { observationTimeoutMs: 8001 }]) {
  assert.throws(() => createNativeForumControlReadBearer({ ...options, ...config }), /Invalid native forum read binding/u);
}
for (const invalid of [request("webhook"), request("request", { method: "GET" }),
  request("request", { url: origin + "/api/forum-control/request?untrusted=1" }),
  request("request", { url: "https://untrusted.invalid/api/forum-control/request" }),
  request("request", { url: origin + "/api/forum-control/request/" }),
  request("request", { headers: { Cookie: "" } }), request("request", { headers: { Cookie: "actor=forged" } }),
  request("request", { headers: { Authorization: "Basic abc" } }),
  request("request", { headers: { Authorization: "Bearer  abc" } }),
  request("request", { headers: { Authorization: "Bearer tokenA, Bearer tokenB" } }),
  request("request", { headers: { Authorization: "Bearer " + "a".repeat(2049) } })]) {
  assert.equal(await admit(invalid), null);
}
assert.equal(calls, 0); assert.equal(connections, 0);

for (const route of ["request", "status"]) {
  operations = [];
  const exact = await admit(request(route));
  assert.deepEqual(exact, { grantId: grant.id, userId: grant.userId, sessionId: grant.sessionId });
  assert.ok(Object.isFrozen(exact));
  assert.deepEqual(operations, ["begin", "owner-lock", "token-1", "session-lock", "grant-lock", "registry-lock", "token-2", "commit"]);
}
assert.equal(connections, 2); assert.equal(commits, 2); assert.equal(ends, 2);

for (const denied of ["provider-inactive", "provider-401"]) {
  state = denied;
  assert.equal(await admit(request()), null, denied);
  assert.equal(connections, 2);
}
const isRedacted = error => error instanceof ForumControlBearerUnavailable &&
  error.message === "Native forum read admission unavailable" && error.cause === undefined &&
  !error.stack.includes(secret) && !error.stack.includes(providerToken);
for (const fault of ["provider-503", "provider-redirect", "provider-poisoned-url", "provider-cookie", "provider-wrong-type",
  "provider-invalid-json", "provider-surrogate-duplicates", "provider-bad-utf8", "provider-bad-claim-depth",
  "provider-bad-shape", "provider-no-active", "provider-stream-overflow", "provider-declared-overflow", "provider-error"]) {
  state = fault;
  await assert.rejects(admit(request()), isRedacted);
  assert.equal(connections, 2);
}
const impatient = createNativeForumControlReadBearer({ ...options, observationTimeoutMs: 4 });
state = "provider-stall-body";
await assert.rejects(impatient(request()), isRedacted);
assert.equal(cancelled, true);
state = "provider-late-response";
await assert.rejects(impatient(request()), isRedacted);
await new Promise(done => setTimeout(done, 30));
assert.equal(connections, 2);

state = "normal";
for (const modified of [{ iss: "https://elsewhere.invalid/api/auth" }, { aud: [binding.resource, "extra"] },
  { client_id: "other" }, { sub: "other" }, { sid: "replacement" }, { token_type: "Refresh" },
  { exp: Math.floor(Date.now() / 1000) - 1 }, { scope: "forum.control.write" },
  { scope: "forum.control.read  offline_access" }]) {
  changeClaim = modified;
  assert.equal(await admit(request()), null);
}
changeClaim = {};
for (const invalid of ["owner-missing", "owner-inactive", "token-inactive", "token-raced", "token-changed", "grant-missing",
  "grant-raced", "grant-repo-changed", "grant-session-changed", "grant-write-scope", "registration-disabled", "session-expired"]) {
  state = invalid;
  assert.equal(await admit(request()), null, invalid);
}
for (const fault of ["connect-error", "lock-error", "commit-unknown"]) {
  state = fault;
  await assert.rejects(admit(request()), isRedacted);
}
assert.equal(connections, ends);
assert.ok(rollbacks > 10);
console.log("Verified synthetic native in-process provider boundary, bounded private claims, exact owned persisted grant, scope only, unconfirmed COMMIT and revocation denied.",
  { calls, connections, commits, rollbacks });
