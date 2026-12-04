import { readFile } from "node:fs/promises";
import { createHash, randomBytes } from "node:crypto";
import { symmetricEncrypt, hashPassword } from "better-auth/crypto";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createHyperdriveAuthRuntime } from "../../app/auth/auth.server";
import type { ForumControlOAuthConfig } from "../../app/forum-control/oauth-provider.server";
import { forumControlScopes } from "../../app/forum-control/write-tool-contract";
import { admitForumControlAccessToken } from "../../app/forum-control/delegation-store.server";
import { PostgresOverviewRequests } from "../../app/forum-control/request-store.server";
import type { OverviewTransportRequest } from "../../app/forum-control/transport-wire.server";
import { createOAuthForumControlMcpFixture } from "../fixtures/forum-control-oauth";
import { installRegistrationPolicyFixture } from "./registration-policy-fixture";
import { installAuthLifecycleFixture } from "./verified-credential-fixture";

const url = process.env.DATABASE_URL;
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) ||
  !new URL(url).pathname.endsWith("_test")) throw new Error("Disposable loopback *_test DB required");
const schema = "forum_control_oauth_test";
const db = new Client({ connectionString: url });
const connection = () => new Client({ connectionString: url, options: "-c search_path=" + schema });
const origin = "http://localhost:5173";
const secret = randomBytes(32).toString("hex");
const clientSecret = randomBytes(32).toString("hex");
const password = "fixture-only-credential-password";
const config: ForumControlOAuthConfig = {
  ownerUserId: "fixture-owner", issuer: origin + "/api/auth",
  clientId: "fixture-site", resource: "http://localhost:8765/mcp",
  redirectUri: "http://localhost:8765/callback", repositoryId: "123",
  loginPage: origin + "/login", consentPage: origin + "/consent",
};
function runtimeFor(binding: ForumControlOAuthConfig) {
  return createHyperdriveAuthRuntime(url!, {
    BETTER_AUTH_SECRET: secret, BETTER_AUTH_URL: origin,
    GOOGLE_CLIENT_ID: "fixture-google", GOOGLE_CLIENT_SECRET: "fixture-google-secret",
  }, connection, undefined, undefined, undefined, binding);
}
const runtime = runtimeFor(config);
const mcp = createOAuthForumControlMcpFixture(config, runtime, clientSecret);
const scopes = [forumControlScopes.read, forumControlScopes.write, "offline_access"];

beforeAll(async () => {
  await db.connect();
  await db.query("drop schema if exists " + schema + " cascade; create schema " + schema);
  await db.query("set search_path to " + schema);
  for (const path of ["0003_gorgeous_donald_blake", "0065_sa04_account_state_foundation"]) {
    await db.query((await readFile("drizzle/" + path + ".sql", "utf8")).replaceAll('"public".', '"' + schema + '".'));
  }
  await installRegistrationPolicyFixture(db);
  await installAuthLifecycleFixture(db);
  // This minimal schema exercises OAuth and request storage, not native forum writes.
  // Forum-domain migrations (including 0084) require the full forum schema.
  // 0085 is transport storage only and is required by request-store retention.
  for (const path of ["0079_forum_control_oauth", "0080_forum_control_request", "0081_forum_control_stage_c", "0082_forum_control_stage_d", "0083_forum_control_stage_e", "0085_forum_control_reserve_budget"]) {
    await db.query((await readFile("drizzle/" + path + ".sql", "utf8")).replaceAll('"public".', '"' + schema + '".'));
  }
  const passwordHash = await hashPassword(password);
  for (const userId of [config.ownerUserId, "fixture-nonowner"]) {
    await db.query('insert into "user"(id,name,email,email_verified,created_at,updated_at) values($1,$1,$2,true,now(),now())',
      [userId, userId + "@example.test"]);
    await db.query("insert into account(id,account_id,provider_id,user_id,password,created_at,updated_at) values($1,$2,'credential',$2,$3,now(),now())",
      [crypto.randomUUID(), userId, passwordHash]);
  }
  // Ephemeral trusted client registration in the disposable schema only.
  // Pinned provider's disableJwtPlugin path uses symmetricEncrypt at rest.
  const storedSecret = await symmetricEncrypt({ key: secret, data: clientSecret });
  await db.query("insert into oauth_client(id,client_id,client_secret,disabled,skip_consent,subject_type,scopes,redirect_uris,token_endpoint_auth_method,application_type,grant_types,response_types,require_pkce) values($1,$2,$3,false,false,'public',$4,$5,'client_secret_post','web',$6,$7,true)",
    [crypto.randomUUID(), config.clientId, storedSecret, scopes, [config.redirectUri], ["authorization_code", "refresh_token"], ["code"]]);
  await db.query("insert into oauth_resource(id,identifier,name,access_token_ttl,allowed_scopes,disabled) values($1,$2,'Local fixture',300,$3,false)",
    [crypto.randomUUID(), config.resource, scopes]);
  await db.query("insert into oauth_client_resource(id,client_id,resource_id) values($1,$2,$3)",
    [crypto.randomUUID(), config.clientId, config.resource]);
});

// Each scenario starts with its own disposable rate-limit state. The real
// native limiter remains active throughout the entire scenario; no production
// configuration or session/token/grant state is changed.
beforeEach(async () => {
  await db.query("truncate " + schema + ".rate_limit");
});

afterAll(async () => {
  await db.query("set search_path to public");
  await db.query("drop schema if exists " + schema + " cascade");
  await db.end();
});

async function login(userId = config.ownerUserId): Promise<string> {
  const response = await runtime.handle(new Request(config.issuer + "/sign-in/email", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ email: userId + "@example.test", password }),
  }));
  expect(response.status).toBe(200);
  const cookie = response.headers.getSetCookie().find(value => value.includes("session_token="))?.split(";", 1)[0];
  if (!cookie) throw new Error("Fixture sign-in did not issue a genuine session cookie");
  return cookie;
}

function form(endpoint: string, params: Record<string, string>, auth = runtime) {
  return auth.handle(new Request(config.issuer + "/oauth2/" + endpoint, {
    method: "POST", body: new URLSearchParams({ client_id: config.clientId, client_secret: clientSecret, ...params }),
  }));
}

async function authorize(cookie: string, allowedScopes: string[], overrides: Record<string, string> = {}) {
  const verifier = randomBytes(32).toString("base64url");
  const state = randomBytes(16).toString("hex");
  const query = new URLSearchParams({
    client_id: config.clientId, redirect_uri: config.redirectUri, response_type: "code",
    resource: config.resource, scope: allowedScopes.join(" "), state, prompt: "consent",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256",
    ...overrides,
  });
  const response = await runtime.handle(new Request(config.issuer + "/oauth2/authorize?" + query, {
    headers: { Cookie: cookie, Accept: "text/html" },
  }));
  return { verifier, state, response };
}

async function consent(cookie: string, response: Response, accept = true): Promise<Response> {
  const location = response.headers.get("Location");
  if (!location) throw new Error("Expected native authorization redirect");
  const page = new URL(location, origin);
  expect(page.origin + page.pathname).toBe(config.consentPage);
  return runtime.handle(new Request(config.issuer + "/oauth2/consent", {
    method: "POST", headers: { Cookie: cookie, Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ accept, oauth_query: page.search.slice(1) }),
  }));
}

async function issueCode(cookie: string, allowedScopes: string[]) {
  const auth = await authorize(cookie, allowedScopes);
  const accepted = await consent(cookie, auth.response);
  const data = await accepted.json() as { url?: string };
  if (!data.url) throw new Error("Expected native consent callback");
  const callback = new URL(data.url);
  expect(callback.origin + callback.pathname).toBe(config.redirectUri);
  expect(callback.searchParams.get("state")).toBe(auth.state);
  const code = callback.searchParams.get("code");
  if (!code) throw new Error("Expected actual native authorization code");
  return { code, verifier: auth.verifier };
}

type Tokens = { access_token: string; refresh_token: string; token_type: string };
async function exchange(cookie: string, allowedScopes: string[]): Promise<Tokens> {
  const { code, verifier } = await issueCode(cookie, allowedScopes);
  const response = await form("token", {
    grant_type: "authorization_code", code, code_verifier: verifier,
    redirect_uri: config.redirectUri, resource: config.resource,
  });
  expect(response.status).toBe(200);
  const tokens = await response.json() as Tokens;
  expect(tokens.token_type).toBe("Bearer");
  expect(typeof tokens.access_token).toBe("string");
  return tokens;
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected JSON object");
  return value as Record<string, unknown>;
}
async function json(response: Response): Promise<Record<string, unknown>> {
  return record(await response.json());
}
async function toolResult(response: Response) {
  return record((await json(response)).result);
}
const introspect = (token: string, auth = runtime) => form("introspect", { token, token_type_hint: "access_token" }, auth);
const refresh = (token: string, auth = runtime) => form("token", { grant_type: "refresh_token", refresh_token: token, resource: config.resource }, auth);
const call = (token: string, name: string, args: object = {}, handler = mcp, endpoint = config.resource) => handler(new Request(endpoint, {
  method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json",
    Accept: "application/json, text/event-stream" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
}));
const step = { taskId: "e8a018dd-8428-45d0-8a39-95a2f9bbab01", targetIndex: 0, stepIndex: 0 };

describe("real local Vico OAuth and MCP lifecycle", () => {
  it("requires PKCE, live exact Owner, the registered resource and explicit consent", async () => {
    const owner = await login();
    const foreign = await login("fixture-nonowner");
    const rejected = await authorize(foreign, scopes);
    const foreignLocation = rejected.response.headers.get("Location");
    expect(foreignLocation ?? "").not.toContain("code=");
    if (foreignLocation && new URL(foreignLocation, origin).pathname === "/consent") {
      const refused = await consent(foreign, rejected.response);
      expect(refused.status).toBeGreaterThanOrEqual(400);
    } else {
      expect(rejected.response.status >= 400 ||
        (foreignLocation !== null && new URL(foreignLocation, origin).searchParams.has("error"))).toBe(true);
    }
    const invalidResource = await authorize(owner, scopes, { resource: "https://wrong.example/mcp" });
    expect(invalidResource.response.headers.get("Location") ?? "").not.toContain("code=");
    const invalidPkce = await authorize(owner, scopes, { code_challenge_method: "plain" });
    expect(invalidPkce.response.headers.get("Location") ?? "").not.toContain("code=");
    const declined = await authorize(owner, scopes);
    const refusal = await consent(owner, declined.response, false);
    expect(JSON.stringify(await refusal.json())).not.toContain("code=");
    const { code, verifier } = await issueCode(owner, scopes);
    expect((await form("token", { grant_type: "authorization_code", code, code_verifier: verifier + "wrong",
      redirect_uri: config.redirectUri, resource: config.resource })).status).toBeGreaterThanOrEqual(400);
    expect((await db.query("select count(*)::int as n from forum_control_grant")).rows[0].n).toBe(0);
  });

  it("uses native-issued scopes and original session; refresh rotates and native revoke blocks both tools and refresh", async () => {
    const cookie = await login();
    const read = await exchange(cookie, [forumControlScopes.read]);
    const readResult = await toolResult(await call(read.access_token, "read_admin_overview"));
    expect(record(readResult.structuredContent).status).toBe("read-ok");
    expect((await toolResult(await call(read.access_token, "pin_topic", step))).isError).toBe(true);
    const both = await exchange(cookie, scopes);
    expect(typeof both.refresh_token).toBe("string");
    const first = await json(await introspect(both.access_token));
    expect(first).toMatchObject({ active: true, sub: config.ownerUserId, client_id: config.clientId });
    const writeResult = await toolResult(await call(both.access_token, "pin_topic", step));
    expect(record(writeResult.structuredContent).status).toBe("unavailable");
    const renewed = await refresh(both.refresh_token);
    expect(renewed.status).toBe(200);
    const next = await renewed.json() as Tokens;
    expect(next.refresh_token).not.toBe(both.refresh_token);
    expect((await json(await introspect(next.access_token))).sid).toBe(first.sid);
    const revoked = await form("revoke", { token: next.refresh_token, token_type_hint: "refresh_token" });
    expect(revoked.ok).toBe(true);
    expect(await (await introspect(next.access_token)).json()).toEqual({ active: false });
    expect((await call(next.access_token, "read_admin_overview")).status).toBe(401);
    expect((await refresh(next.refresh_token)).status).toBeGreaterThanOrEqual(400);
  });

  it("never switches to a replacement Owner session after the original is deleted", async () => {
    const original = await login();
    const tokens = await exchange(original, scopes);
    const claims = await json(await introspect(tokens.access_token));
    if (typeof claims.sid !== "string") throw new Error("Missing original session");
    const replacement = await login();
    expect(replacement).not.toBe(original);
    await db.query("delete from session where id=$1", [claims.sid]);
    expect(await (await introspect(tokens.access_token)).json()).toEqual({ active: false });
    expect((await call(tokens.access_token, "read_admin_overview")).status).toBe(401);
    expect((await refresh(tokens.refresh_token)).status).toBeGreaterThanOrEqual(400);
  });

  it("terminates an actual OAuth source session through canonical sign-out without replacement-session revival", async () => {
    const cookie = await login();
    const tokens = await exchange(cookie, scopes);
    expect(typeof tokens.refresh_token === "string" && tokens.refresh_token.length > 0).toBe(true);
    const claims = await json(await introspect(tokens.access_token));
    if (typeof claims.sid !== "string") throw new Error("Missing original session");
    const originalId = claims.sid;
    expect(claims.active).toBe(true);
    const original = await runtime.getSession(new Headers({ Cookie: cookie }));
    expect(original.session?.session.id === originalId).toBe(true);
    expect((await db.query("select id from session where id=$1 and user_id=$2", [originalId, config.ownerUserId])).rowCount).toBe(1);
    expect((await call(tokens.access_token, "read_admin_overview")).status).toBe(200);

    const signedOut = await runtime.handle(new Request(config.issuer + "/sign-out", {
      method: "POST", headers: { Cookie: cookie, Origin: origin, "Content-Type": "application/json" },
      body: "{}",
    }));
    expect(signedOut.status).toBe(200);
    expect((await json(signedOut)).success).toBe(true);
    // Native sign-out may return success even if deletion failed: require
    // the actual persisted source session to have been removed.
    expect((await db.query("select id from session where id=$1", [originalId])).rowCount).toBe(0);
    expect((await json(await introspect(tokens.access_token))).active).toBe(false);
    expect((await call(tokens.access_token, "read_admin_overview")).status).toBe(401);

    const replacementCookie = await login();
    const replacement = await runtime.getSession(new Headers({ Cookie: replacementCookie }));
    if (!replacement.session) throw new Error("Missing replacement session");
    expect(replacement.session.user.id === config.ownerUserId).toBe(true);
    expect(replacement.session.session.id !== originalId).toBe(true);
    expect((await db.query("select id from session where id=$1 and user_id=$2", [
      replacement.session.session.id, config.ownerUserId,
    ])).rowCount).toBe(1);
    expect((await json(await introspect(tokens.access_token))).active).toBe(false);
    expect((await call(tokens.access_token, "read_admin_overview")).status).toBe(401);
    const refused = await refresh(tokens.refresh_token);
    expect(refused.status).toBe(400);
    expect((await json(refused)).error === "invalid_grant").toBe(true);
    expect((await db.query("select id from session where id=$1", [originalId])).rowCount).toBe(0);
    expect((await db.query("select id from session where id=$1", [replacement.session.session.id])).rowCount).toBe(1);
  });

  it("denies a previously issued grant on current Owner or audience change, and inactive AccountState", async () => {
    const cookie = await login();
    const tokens = await exchange(cookie, scopes);
    const claims = await json(await introspect(tokens.access_token));
    if (typeof claims.sid !== "string") throw new Error("Missing original session");
    expect(claims.active).toBe(true);
    const changedOwner = { ...config, ownerUserId: "fixture-nonowner" };
    const otherRuntime = runtimeFor(changedOwner);
    const otherMcp = createOAuthForumControlMcpFixture(changedOwner, otherRuntime, clientSecret);
    expect(await json(await introspect(tokens.access_token, otherRuntime))).toEqual({ active: false });
    expect((await call(tokens.access_token, "read_admin_overview", {}, otherMcp)).status).toBe(401);
    expect((await refresh(tokens.refresh_token, otherRuntime)).status).toBeGreaterThanOrEqual(400);

    const wrongAudience = { ...config, resource: "http://localhost:8765/other-mcp" };
    const audienceRuntime = runtimeFor(wrongAudience);
    const audienceMcp = createOAuthForumControlMcpFixture(wrongAudience, audienceRuntime, clientSecret);
    expect(await json(await introspect(tokens.access_token, audienceRuntime))).toEqual({ active: false });
    expect((await call(tokens.access_token, "read_admin_overview", {}, audienceMcp, wrongAudience.resource)).status).toBe(401);

    // Keep the original session present to isolate AccountState admission
    // from the provider's native session-deletion and expiry checks.
    await db.query('update "user" set deactivated_at=now(),deactivated_by_user_id=$2,retain_at_least_until=now()+interval \'2 years\' where id=$1',
      [config.ownerUserId, "fixture-nonowner"]);
    try {
      expect((await db.query("select id from session where id=$1", [claims.sid])).rowCount).toBe(1);
      expect(await json(await introspect(tokens.access_token))).toEqual({ active: false });
      expect((await call(tokens.access_token, "read_admin_overview")).status).toBe(401);
      expect((await refresh(tokens.refresh_token)).status).toBeGreaterThanOrEqual(400);
    } finally {
      // Synthetic state only; no application reactivation capability.
      await db.query('update "user" set deactivated_at=null,deactivated_by_user_id=null,retain_at_least_until=null where id=$1',
        [config.ownerUserId]);
    }
  });

  it("revokes an exact delegation through the Owner-only server capability", async () => {
    const cookie = await login();
    const tokens = await exchange(cookie, scopes);
    const claims = await json(await introspect(tokens.access_token));
    if (typeof claims.sid !== "string") throw new Error("Missing original session");
    const grants = await db.query<{ id: string }>("select id from forum_control_grant where session_id=$1 and revoked_at is null", [claims.sid]);
    expect(grants.rows).toHaveLength(1);
    const grantId = grants.rows[0].id;
    const capability = runtime.forumControl;
    if (!capability) throw new Error("Missing local OAuth grant capability");
    const foreign = await login("fixture-nonowner");
    await expect(capability.revokeGrant(new Headers({ Cookie: foreign }), grantId)).rejects.toThrow();
    expect(await capability.revokeGrant(new Headers({ Cookie: cookie }), grantId)).toBe(true);
    expect(await capability.revokeGrant(new Headers({ Cookie: cookie }), grantId)).toBe(false);
    expect(await json(await introspect(tokens.access_token))).toEqual({ active: false });
    expect((await call(tokens.access_token, "read_admin_overview")).status).toBe(401);
    expect((await refresh(tokens.refresh_token)).status).toBeGreaterThanOrEqual(400);
  });

  it("persists one admitted request and one claim; only a matching published receipt releases its unexpired result", async () => {
    const tokens = await exchange(await login(), [forumControlScopes.read]);
    const grant = await admitForumControlAccessToken(db, config, tokens.access_token,
      await json(await introspect(tokens.access_token)), forumControlScopes.read);
    const store = new PostgresOverviewRequests(db, config);
    const request: OverviewTransportRequest = { version: 1, tool: "read_admin_overview", requestId: crypto.randomUUID(), arguments: {} };
    const row = await store.register(request, grant);
    const repeated = await store.register(request, grant);
    expect(repeated.requestRef).toBe(row.requestRef);
    expect(repeated.expiresAt).toEqual(row.expiresAt);
    expect(repeated.receiptRef).toBe(row.receiptRef);
    expect(await store.claim(row.id)).toBeNull();
    const delivery = { deliveryId: crypto.randomUUID(), commentId: "42",
      envelope: { version: 1 as const, kind: "request" as const, requestId: row.id, ref: row.requestRef } };
    expect(await store.accept({ ...delivery, envelope: { ...delivery.envelope, ref: crypto.randomUUID() } })).toBeNull();
    expect((await store.accept(delivery))?.acceptedAt).toBeInstanceOf(Date);
    // Separate request connections exercise the actual database locks.
    const competing = connection();
    await competing.connect();
    try {
      const otherStore = new PostgresOverviewRequests(competing, config);
      const claims = await Promise.all([store.claim(row.id), otherStore.claim(row.id)]);
      expect(claims.filter(Boolean)).toHaveLength(1);
    } finally { await competing.end(); }
    let reads = 0;
    const receipt = await store.completeOverview(row.id, async actor => {
      expect(actor.id).toBe(grant.id);
      reads++;
      return { status: "read-ok", result: { localMarker: "protected" } };
    });
    expect(receipt?.outcome).toBe("read-ok");
    expect(await store.completeOverview(row.id, async () => { throw new Error("Must not repeat reader"); })).toBeNull();
    expect(await store.claim(row.id)).toBeNull();
    expect(await store.accept(delivery)).not.toBeNull();
    expect(reads).toBe(1);
    expect(await store.readPublished(row.id, grant, row.receiptRef, "43", async () => true)).toBeNull();
    expect(await store.recordReceiptPublication(row.id, grant, crypto.randomUUID(), "43")).toBeNull();
    expect((await store.recordReceiptPublication(row.id, grant, row.receiptRef, "43"))?.receiptCommentId).toBe("43");
    expect((await store.recordReceiptPublication(row.id, grant, row.receiptRef, "44"))?.receiptCommentId).toBe("43");
    expect(await store.readPublished(row.id, grant, row.receiptRef, "43")).toBeNull();
    expect(await store.readPublished(row.id, grant, row.receiptRef, "43", async () => false)).toBeNull();
    expect(await store.readPublished(row.id, grant, row.receiptRef, "43", async () => true)).toEqual({
      status: "read-ok", result: { localMarker: "protected" },
    });
    await db.query("update forum_control_request set expires_at=clock_timestamp()-interval '1 second' where id=$1", [row.id]);
    expect(await store.readPublished(row.id, grant, row.receiptRef, "43", async () => true)).toBeNull();
    expect((await store.inspect(row.id, grant))?.expired).toBe(true);
    expect((await db.query("select result from forum_control_request where id=$1", [row.id])).rows[0]?.result).toBeNull();
    expect((await store.register(request, grant)).requestRef).toBe(row.requestRef);
    expect(await store.accept(delivery)).toBeNull();
  });

  it("denies a foreign or revoked grant before acceptance, execution or result delivery", async () => {
    const cookie = await login();
    const tokens = await exchange(cookie, scopes);
    const grant = await admitForumControlAccessToken(db, config, tokens.access_token,
      await json(await introspect(tokens.access_token)), forumControlScopes.read);
    const otherTokens = await exchange(cookie, [forumControlScopes.read]);
    const otherGrant = await admitForumControlAccessToken(db, config, otherTokens.access_token,
      await json(await introspect(otherTokens.access_token)), forumControlScopes.read);
    const store = new PostgresOverviewRequests(db, config);
    const request: OverviewTransportRequest = { version: 1, tool: "read_admin_overview", requestId: crypto.randomUUID(), arguments: {} };
    const row = await store.register(request, grant);
    expect(await store.inspect(row.id, otherGrant)).toBeNull();
    await expect(store.register(request, otherGrant)).rejects.toThrow();
    const delivery = { deliveryId: crypto.randomUUID(), commentId: "44",
      envelope: { version: 1 as const, kind: "request" as const, requestId: row.id, ref: row.requestRef } };
    expect((await store.accept(delivery))?.acceptedAt).toBeInstanceOf(Date);
    const capability = runtime.forumControl;
    if (!capability) throw new Error("Missing local grant capability");
    expect(await capability.revokeGrant(new Headers({ Cookie: cookie }), grant.id)).toBe(true);
    await expect(store.accept(delivery)).rejects.toThrow();
    await expect(store.claim(row.id)).rejects.toThrow();
    await expect(store.inspect(row.id, grant)).rejects.toThrow();
    expect((await db.query("select started_at,result from forum_control_request where id=$1", [row.id])).rows[0])
      .toEqual({ started_at: null, result: null });
  });
});
