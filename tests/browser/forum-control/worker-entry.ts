/** Local acceptance entry only; not imported by production. */
import { Client } from "pg";
import { AsyncLocalStorage } from "node:async_hooks";
import { actionsIssuer } from "../../../app/forum-control/recovery.server";
import { createApplication } from "../../../workers/app";
import { createHyperdriveAuthRuntime, type BetterAuthEnvironment } from "../../../app/auth/auth.server";
import { resolveRuntimeDatabaseConnectionStrings } from "../../../workers/database-bindings";
import { createOAuthForumControlMcpFixture } from "../../fixtures/forum-control-oauth";
import { config, databaseName, origin, recoveryBinding } from "./config";
import { createGitHubInboxClient, type GitHubInboxBinding } from "../../../app/forum-control/github-transport.server";
import { createOverviewIngress, isForumControlIngress } from "../../../app/forum-control/overview-ingress.server";
import { adminOverviewDescriptor } from "../../../app/forum-control/overview-tool-contract";
import { connectedReadDescriptors, requestStatusDescriptor } from "../../../app/forum-control/task-tool-contract";
import { topicFlagWriteTools, isTopicFlagWriteTool } from "../../../app/forum-control/pin-command.server";
import { writeToolDescriptor } from "../../../app/forum-control/write-tool-contract";
import { decodeTransportJson, inspectionOperation, isRecord, readBoundedBody } from "../../../app/forum-control/transport-wire.server";

// Aggregate-only local cost probe. Never retain SQL text, parameters or DTOs.
const cost = { sql: 0, ingress: 0, github: 0, jwks: 0, fixture_sql: 0, fixture_ingress: 0 };
const fixtureCostScope = new AsyncLocalStorage<boolean>();
// Request-scoped, disposable fixture only. Simulate loss of the canonical
// category source without failing OAuth, receipt storage or GitHub delivery.
const fixtureReadOutage = new AsyncLocalStorage<"category" | "retained" | null>();
const nativeQuery = Client.prototype.query;
Client.prototype.query = function(this: Client, ...args: unknown[]) {
  if (fixtureCostScope.getStore()) cost.fixture_sql++; else cost.sql++;
  // pg.Pool.query delegates to Client.query(text, values, callback).
  // Direct Client/PoolClient callers can instead await the returned Promise.
  // Settle exactly the requested completion channel, including on failure.
  const callback = typeof args[2] === "function" ? args[2] : args[1];
  if (fixtureReadOutage.getStore() === "category" && typeof args[0] === "string" && /\bfrom forum_categories\b/.test(args[0])) {
    const error = Object.assign(new Error("Fixture canonical category source unavailable"), { code: "57014" });
    if (typeof callback === "function") {
      queueMicrotask(() => callback(error));
      return;
    }
    return Promise.reject(error);
  }
  // Simulate an unavailable retained result while the request metadata and
  // verified receipt remain readable. Do not mutate the actual stored row.
  if (fixtureReadOutage.getStore() === "retained" && typeof args[0] === "string" &&
      args[0].startsWith("select result,input from forum_control_request where id=$1")) {
    const result = { rows: [], rowCount: 0 };
    if (typeof callback === "function") {
      queueMicrotask(() => callback(null, result));
      return;
    }
    return Promise.resolve(result);
  }
  return Reflect.apply(nativeQuery, this, args);
} as typeof Client.prototype.query;

const inbox: GitHubInboxBinding = {
  repositoryId: "123", repositoryOwnerId: "456", appId: "789", installationId: "234", botUserId: "567",
  inboxIssueId: "345", inboxNumber: 7, owner: "local-owner", repository: "private-inbox",
};
// Only the local fixture rewrites the fixed GitHub origin to its disposable
// HTTP server. No production adapter receives this fetch implementation.
const fixtureGitHubFetch: typeof fetch = (input, init) => {
  if (typeof input !== "string") throw new Error("Unexpected fixture transport");
  const url = new URL(input);
  if (url.origin !== "https://api.github.com") throw new Error("Unexpected fixture destination");
  cost.github++;
  return fetch("http://127.0.0.1:4243" + url.pathname + url.search, init);
};

type FixtureEnv = Env & BetterAuthEnvironment & { FORUM_CONTROL_FIXTURE_CLIENT_SECRET?: string };
const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
const webApplication = createApplication();
let localRequestLimit = 10000;
class FixtureBudgetRefused extends Error {}
let localActionsKeys: Promise<CryptoKeyPair> | undefined;
function actionsKeys() {
  return localActionsKeys ??= crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]) }, true, ["sign", "verify"]);
}
const encode = (value: Uint8Array) => btoa(String.fromCharCode(...value)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");


// Canonical document actions and protected evidence routes exercised by the
// local fixture enter the actual application, with the same DB guards.
function isCanonicalWebRoute(request: Request, pathname: string): boolean {
  if (request.method === "GET" && /^\/en\/attention\/complaints\/[^/]+\/(?:appeals\/[^/]+\/)?evidence\/[^/]+$/.test(pathname)) return true;
  return request.method === "POST" && (pathname === "/en/admin/authorization" ||
    pathname === "/en/settings/forum" || pathname === "/en/admin/measures" || /^\/en\/(?:admin|account)\/measures\/[^/]+$/.test(pathname) ||
    /^\/en\/users\/[^/]+\/owner\/deactivate$/.test(pathname) ||
    /^\/en\/attention\/complaints\/(?:settings|[^/]+(?:\/review|\/appeals\/[^/]+)?)$/.test(pathname) ||
    /^\/en\/complaints\/[^/]+\/result$/.test(pathname));
}

async function isDisposableDatabase(connectionString: string): Promise<boolean> {
  const db = new Client({ connectionString });
  await db.connect();
  try {
    const result = await db.query("select current_database() db,current_schema() schema");
    return result.rows[0]?.db === databaseName && result.rows[0]?.schema === "public";
  } finally { await db.end(); }
}
const page = (body: string) => new Response("<!doctype html><html lang=en><meta charset=utf-8><title>Local OAuth fixture</title>" + body,
  { headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } });

export default {
  async fetch(request: Request, env: FixtureEnv, ctx: ExecutionContext): Promise<Response> {
    const fixtureRequest = new URL(request.url).pathname.startsWith("/_fixture/");
    return fixtureCostScope.run(fixtureRequest, async () => {
    if (fixtureRequest) cost.fixture_ingress++; else cost.ingress++;
    const url = new URL(request.url);
    if (url.origin !== origin || env.BETTER_AUTH_URL !== origin || !env.FORUM_CONTROL_FIXTURE_CLIENT_SECRET) {
      return new Response(null, { status: 404, headers });
    }
    const { webConnectionString, localizationConnectionString } = resolveRuntimeDatabaseConnectionStrings(env);
    // This guard exists only in the harness, even on a real ingress path.
    if (!await fixtureCostScope.run(true, () => isDisposableDatabase(webConnectionString))) return new Response(null, { status: 404, headers });
    if (url.pathname === "/_fixture/budget" && request.method === "POST" &&
        request.headers.get("X-Fixture-Secret") === env.FORUM_CONTROL_FIXTURE_CLIENT_SECRET) {
      const body = decodeTransportJson(await readBoundedBody(request, 128));
      if (!isRecord(body) || Object.keys(body).join() !== "limit" || (body.limit !== 0 && body.limit !== 1 && body.limit !== 10000)) return new Response(null, { status: 400 });
      localRequestLimit = body.limit;
      return new Response(null, { status: 204, headers });
    }
    if (url.pathname === "/_fixture/cost" && request.method === "GET" &&
        request.headers.get("X-Fixture-Secret") === env.FORUM_CONTROL_FIXTURE_CLIENT_SECRET) return Response.json(cost, { headers });
    if (url.pathname === "/_fixture/recovery-state" && request.method === "POST" &&
        request.headers.get("X-Fixture-Secret") === env.FORUM_CONTROL_FIXTURE_CLIENT_SECRET) {
      const body = decodeTransportJson(await readBoundedBody(request, 128));
      if (!isRecord(body) || Object.keys(body).join() !== "requestId" || typeof body.requestId !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(body.requestId)) return new Response(null, { status: 400 });
      const db = new Client({ connectionString: webConnectionString }); await db.connect();
      try {
        const row = (await db.query(`select recovery_reserved_at is not null as reserved,started_at is not null as started,
          finished_at is not null as finished,(select coalesce(sum(recoveries),0)::int from forum_control_budget
          where window_start=date_trunc('day',clock_timestamp() at time zone 'UTC') at time zone 'UTC') as recoveries
          from forum_control_request where id=$1`, [body.requestId])).rows[0];
        return row ? Response.json(row, { headers }) : new Response(null, { status: 404, headers });
      } finally { await db.end(); }
    }
    // Local mock issuer only, behind both disposable DB and fixture secret.
    if (url.pathname === "/_fixture/actions-token") {
      if (request.method !== "POST" || request.headers.get("X-Fixture-Secret") !== env.FORUM_CONTROL_FIXTURE_CLIENT_SECRET) return new Response(null, { status: 404 });
      const input = decodeTransportJson(await readBoundedBody(request, 4096));
      if (!isRecord(input) || Object.keys(input).some(k => k !== "overrides") || (input.overrides !== undefined && !isRecord(input.overrides))) return new Response(null, { status: 400 });
      const now = Math.floor(Date.now() / 1000), json = (v: unknown) => encode(new TextEncoder().encode(JSON.stringify(v)));
      const claims = { iss: actionsIssuer, aud: origin + "/api/forum-control/actions", sub: "local-private-runner",
        repository: inbox.owner + "/" + inbox.repository, repository_id: inbox.repositoryId, repository_owner_id: inbox.repositoryOwnerId,
        repository_visibility: "private", ref: recoveryBinding.ref, sha: recoveryBinding.sha, workflow_sha: recoveryBinding.sha,
        workflow_ref: inbox.owner + "/" + inbox.repository + "/.github/workflows/forum-control-recovery.yml@" + recoveryBinding.ref,
        event_name: "workflow_dispatch", runner_environment: "github-hosted", run_id: "1234", run_attempt: "1", jti: crypto.randomUUID(), iat: now, nbf: now - 1, exp: now + 300,
        ...(isRecord(input.overrides) ? input.overrides : {}) };
      const message = json({ alg: "RS256", typ: "JWT", kid: "local-actions" }) + "." + json(claims);
      const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", (await actionsKeys()).privateKey, new TextEncoder().encode(message));
      return Response.json({ token: message + "." + encode(new Uint8Array(signature)) }, { headers });
    }
    if (isCanonicalWebRoute(request, url.pathname)) {
      // The real application also loads localization through its own binding.
      // Never enter it on a different database or activate any mail transport.
      if (localizationConnectionString !== webConnectionString &&
          !await isDisposableDatabase(localizationConnectionString)) {
        return new Response(null, { status: 404, headers });
      }
      const webEnv = { ...env, VICO_OWNER_USER_ID: config.ownerUserId, AUTH_MAIL_MODE: "disabled" };
      return webApplication.fetch(request, webEnv, ctx);
    }
    const runtime = createHyperdriveAuthRuntime(webConnectionString, env, undefined, undefined, undefined, undefined, config);
    if (url.pathname.startsWith("/api/auth/") || url.pathname === "/.well-known/oauth-authorization-server/api/auth") {
      return runtime.handle(request);
    }
    if (url.pathname === "/mcp" || url.pathname === "/.well-known/oauth-protected-resource/mcp" || isForumControlIngress(url.pathname)) {
      const secret = env.FORUM_CONTROL_FIXTURE_CLIENT_SECRET;
      const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", hash: "SHA-256",
        modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, false, ["sign", "verify"]);
      if (!("privateKey" in pair)) throw new Error("Invalid fixture key pair");
      const ingress = createOverviewIngress({ origin, oauth: config, inbox, requestLimitPerDay: localRequestLimit,
        webhookSecret: secret, clientSecret: secret, connectionString: webConnectionString, auth: runtime,
        localizationConnectionString, mode: "local", integrationFacts: {
          webBindingPresent: true, localizationBindingPresent: true,
          googleParametersPresent: false, bucketBound: false,
          generationEnabled: false, generationAdmissionWired: false, providerWired: false, enqueuerWired: false, consumerWired: false,
        },
        github: createGitHubInboxClient(inbox, pair.privateKey, fixtureGitHubFetch, recoveryBinding),
        recovery: { binding: recoveryBinding, limitPerDay: 10, jwksFetch: async input => {
          if (String(input) !== actionsIssuer + "/.well-known/jwks") throw new Error("Unexpected JWKS endpoint");
          cost.jwks++;
          const jwk = await crypto.subtle.exportKey("jwk", (await actionsKeys()).publicKey);
          return Response.json({ keys: [{ ...jwk, kid: "local-actions", use: "sig", alg: "RS256" }] });
        } } });
      const readOutage = (source: Request) => source.headers.get("X-Fixture-Category-Outage") === secret
        ? "category" : source.headers.get("X-Fixture-Retained-Outage") === secret ? "retained" : null;
      if (isForumControlIngress(url.pathname))
        return fixtureReadOutage.run(readOutage(request), () => ingress(request, task => ctx.waitUntil(task)));

      async function transport(source: Request, endpoint: "request" | "status", body: object) {
        const response = await fixtureReadOutage.run(readOutage(source), () =>
          ingress(new Request(origin + "/api/forum-control/" + endpoint, {
            method: "POST", headers: { Authorization: source.headers.get("Authorization") ?? "", "Content-Type": "application/json" },
            body: JSON.stringify(body),
          })));
        // This in-process ingress emits 429 only at its pre-dispatch budget
        // gate. Keep it distinct from a missing response or other failure.
        if (response.status === 429) throw new FixtureBudgetRefused();
        if (!response.ok) throw new Error("Fixture transport denied");
        const value = decodeTransportJson(await readBoundedBody(response, 131072));
        if (!isRecord(value)) throw new Error("Invalid fixture transport response");
        return value;
      }
      const status = (source: Request, requestId: string) => transport(source, "status", { requestId });
      return createOAuthForumControlMcpFixture(config, runtime, secret, {
        descriptor: adminOverviewDescriptor,
        statusDescriptor: requestStatusDescriptor,
        async status(source, requestId) {
          try { return await status(source, requestId); }
          catch (error) {
            if (!(error instanceof FixtureBudgetRefused)) throw error;
            // This only denies the observation, not the existing command.
            return { requestId, transport: "unavailable", status: "unavailable", code: "status-budget-exhausted" };
          }
        },
        writes: topicFlagWriteTools.map(writeToolDescriptor),
        additional: connectedReadDescriptors.filter(tool => tool.name !== adminOverviewDescriptor.name && tool.name !== requestStatusDescriptor.name),
        async call(source, tool = "read_admin_overview", args = {}) {
          const requestId = crypto.randomUUID();
          const input = { version: 1, tool, requestId, arguments: args };
          const deadline = Date.now() + 8000;
          let retriedDelivery = false;
          let recoveryAttempted = false;
          const started = Date.now();
          let outcome: Record<string, unknown>;
          try {
            outcome = await transport(source, "request", input);
            // Local fault injection after the first response is lost; no
            // second request or status poll is made inside this call.
            if (source.headers.get("X-Fixture-Initial-Response-Loss") === secret) throw new Error("Fixture initial response loss");
          }
          catch (error) {
            const refused = error instanceof FixtureBudgetRefused;
            const status = refused ? "unavailable" : "outcome-unknown";
            const code = refused ? "request-budget-exhausted" : "transport-unavailable";
            // Even if the first response disappeared, the request and task
            // IDs are known. The canonical command ID may not be known yet.
            // Return correlation, never manufacture a fresh dispatch.
            if (isTopicFlagWriteTool(tool)) {
              if (!isRecord(args) || typeof args.taskId !== "string") throw new Error("Missing write task identity", { cause: error });
              return { requestId, taskId: args.taskId, op: tool,
                status, code };
            }
            // A refusal proves this attempt did not register. Otherwise
            // registration is unknown; retain the original correlation.
            return { requestId,
              ...(tool === "prepare_task" || tool === "read_task_status" ? {} : { op: inspectionOperation(tool) ?? tool }),
              status, code };
          }
          // Bounded synchronous tool wait; the separate status tool continues
          // the SAME ID if GitHub delivery does not finish in this window.
          for (let attempt = 0; outcome.status === "pending" && attempt < 24 && Date.now() < deadline; attempt++) {
            await new Promise(resolve => setTimeout(resolve, 200));
            const canonicalId = typeof outcome.requestId === "string" ? outcome.requestId : requestId;
            let state: Record<string, unknown>;
            try {
              // Local fault injection only, after the original request has
              // returned pending. Never enters ingress or the public tool schema.
              if (source.headers.get("X-Fixture-Poll-Failure") === secret) throw new Error("Fixture poll failure");
              state = await status(source, canonicalId);
              if (!recoveryAttempted && Date.now() - started >= 2200 && state.status === "pending" &&
                  (state.code === "registered" || state.code === "accepted")) {
                recoveryAttempted = true;
                // Explicit bounded transport recovery inside this original
                // tool request. read_request_status never dispatches anything.
                await ingress(new Request(origin + "/api/forum-control/recover", { method: "POST",
                  headers: { Authorization: source.headers.get("Authorization") ?? "", "Content-Type": "application/json" },
                  body: JSON.stringify({ requestId: canonicalId }) }));
              }
              if (!retriedDelivery && canonicalId === requestId && outcome.code === "request-delivery-unconfirmed" &&
                  state.status === "pending" && state.code === "registered" && Date.now() < deadline) {
                // Status only observes the row. Let the existing request path
                // reconcile delivery once, with the same ID and arguments.
                retriedDelivery = true;
                outcome = await transport(source, "request", input);
                continue;
              }
            } catch {
              if (isTopicFlagWriteTool(tool)) return outcome;
              // The registration already returned pending. Preserve its
              // canonical correlation, not a private payload or a claim of
              // terminal failure. The separate status tool re-admits access.
              return { requestId: canonicalId,
                ...(tool === "prepare_task" || tool === "read_task_status" ? {} : { op: inspectionOperation(tool) ?? tool }),
                status: "pending", code: "status-unavailable" };
            }
            outcome = isRecord(state.receipt) ? state.receipt : {
              requestId: canonicalId,
              ...(tool === "prepare_task" || tool === "read_task_status" ? {} : { op: inspectionOperation(tool) ?? tool }),
              ...(isTopicFlagWriteTool(tool) && isRecord(args) ? { taskId: args.taskId,
                ...(typeof outcome.commandId === "string" ? { commandId: outcome.commandId } : {}) } : {}),
              status: state.status, code: state.code,
            };
          }
          return outcome;
        },
      })(request);
    }
    if (request.method !== "GET") return new Response(null, { status: 405, headers });
    if (url.pathname === "/ready") return new Response("ready", { headers });
    if (url.pathname === "/callback") return page("<h1>Authorization callback</h1>");
    if (url.pathname === "/login") return page(`
      <h1>Local Owner login</h1><form><label>Email <input name=email type=email required></label>
      <label>Password <input name=password type=password required></label><button>Sign in</button></form>
      <p role=status></p><script>
      document.querySelector('form').onsubmit=async e=>{
        e.preventDefault(); const data=Object.fromEntries(new FormData(e.currentTarget));
        if(location.search) data.oauth_query=location.search.slice(1);
        const response=await fetch('/api/auth/sign-in/email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
        if(!response.ok){document.querySelector('[role=status]').textContent='Sign-in denied';return;}
        if(!location.search){document.querySelector('[role=status]').textContent='Signed in';return;}
        const reply=await response.json();const next=typeof reply.url==='string'?new URL(reply.url,location.origin):null;
        if(next&&next.origin===location.origin&&next.pathname==='/consent')location.assign(next.href);
        else document.querySelector('[role=status]').textContent='Sign-in denied';
      };</script>`);
    if (url.pathname === "/consent") return page(`
      <h1>Local forum control consent</h1><p id=scopes></p>
      <button id=approve>Approve</button><button id=deny>Deny</button><p role=status></p>
      <script>
      const query=location.search.slice(1);document.getElementById('scopes').textContent=new URLSearchParams(query).get('scope')||'';
      async function decide(accept){
        const response=await fetch('/api/auth/oauth2/consent',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accept,oauth_query:query})});
        if(!response.ok){document.querySelector('[role=status]').textContent='Consent denied';return;}
        const data=await response.json();const next=typeof data.url==='string'?new URL(data.url,location.origin):null;
        if(next&&next.origin===location.origin&&next.pathname==='/callback')location.assign(next.href);
        else document.querySelector('[role=status]').textContent='Consent denied';
      }
      document.getElementById('approve').onclick=()=>decide(true);document.getElementById('deny').onclick=()=>decide(false);
      </script>`);
    return new Response(null, { status: 404, headers });
    });
  },
} satisfies ExportedHandler<FixtureEnv>;
