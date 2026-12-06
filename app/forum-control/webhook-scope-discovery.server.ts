// Dormant webhook discovery only: no route, write, projection, or network client.
import type { Client } from "pg";
import { AuthLifecycleTransaction } from "../auth/lifecycle-transaction.server";
import { isBoundOwner } from "../authorization/owner";
import { bestEffortDiscardClient, createWebClient } from "../../db/postgres-deadlines";
import { type ForumControlOAuthConfig, validateForumControlOAuthConfig } from "./oauth-provider.server";
import { createForumControlNativeLedgerHost, type NativeLedgerScope } from "./native-ledger-host.server";

type Publication = Readonly<{ requestId: string; ref: string; commentId: string }>;
type RequestProof = Publication & { readonly kind: "request" };
interface ScopeDiscoveryOptions {
  readonly enabled?: boolean;
  readonly connectionString?: string;
  readonly siteOrigin?: string;
  readonly binding?: ForumControlOAuthConfig;
  /** Trusted bridge for the exact provisioned native App/repo/inbox. */
  readonly verifyPublication?: (proof: RequestProof, evidence: object) => boolean | Promise<boolean>;
  /** Fresh unconnected native Client. Injection is only for isolated checks. */
  readonly createClient?: typeof createWebClient;
  /** Monotonic, test overridable; not read from a request. */
  readonly now?: () => number;
}

// Keep this allowlist aligned with the read ledger's exact frozen tool vocabulary.
// The focused proof verifies parity with forum-control-read-delivery.mjs.
const tools = Object.freeze(["list_complaint_cases", "read_complaint_review", "inspect_decide_complaint",
  "prepare_task", "read_task_status"]);
const reserved = "read-delivery-uncertain-v1";
const eligible = " and accepted_at is null and started_at is null and finished_at is null" +
  " and request_comment_id is null and receipt_comment_id is null and outcome is null" +
  " and expires_at>clock_timestamp()";
const discoverySql = "select grant_id as \"grantId\", owner_id as \"userId\", session_id as \"sessionId\"" +
  " from forum_control_request where id=$1 and request_ref=$2 and outcome_code=$3 and tool=any($4::text[])" +
  " and owner_id=$5" + eligible;
const lockedRecheckSql = "select id from forum_control_request where id=$1 and request_ref=$2" +
  " and outcome_code=$3 and tool=any($4::text[]) and owner_id=$5 and grant_id=$6 and session_id=$7" +
  eligible + " for update";
const uuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(v);
const comment = (v: unknown): v is string => typeof v === "string" && /^[1-9][0-9]{0,19}$/u.test(v) &&
  Number.isSafeInteger(Number(v)) && String(Number(v)) === v;
const identity = (v: unknown): v is string => typeof v === "string" && v.length > 0 &&
  v.length <= 512 && v.trim() === v;
function exact(v: unknown, keys: readonly string[]): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype &&
    Reflect.ownKeys(v).length === keys.length && keys.every(key => Object.hasOwn(v,key));
}
function marker(v: unknown): v is object {
  return v !== null && typeof v === "object" && Object.getPrototypeOf(v) === null &&
    Object.isFrozen(v) && Reflect.ownKeys(v).length === 0;
}

/**
 * Entirely server-owned. Call discover outside any DB transaction: consume
 * only opaque native webhook evidence, then perform one fixed read-only lookup.
 * Its output is a routing hint, not authority to claim or read any projection.
 * For the claim-only ledger use returned transact / lockForClaim together,
 * original publication/evidence, the normal independent publication verifier,
 * and no release authorization. Existing claimVerifiedRequest still verifies the
 * envelope and reserves the original row atomically; this helper never claims.
 */
export function createForumControlWebhookScopeDiscovery({
  enabled = false, connectionString, siteOrigin, binding: config, verifyPublication,
  createClient = createWebClient, now = () => performance.now(),
}: ScopeDiscoveryOptions = {}) {
  if (enabled === false) return null;
  if (enabled !== true || !identity(connectionString) || !identity(siteOrigin) ||
      !config || typeof verifyPublication !== "function" || typeof createClient !== "function" ||
      typeof now !== "function") throw new TypeError("Incomplete native webhook discovery configuration");
  const origin = new URL(siteOrigin);
  if (origin.protocol !== "https:" || origin.origin !== siteOrigin) throw new TypeError("Invalid native webhook origin");
  const binding = Object.freeze({ ...config });
  validateForumControlOAuthConfig(binding, siteOrigin);
  if (!/^[1-9][0-9]{0,19}$/u.test(binding.repositoryId)) throw new TypeError("Invalid native webhook binding");
  const connection = connectionString, verify = verifyPublication;
  const clients = new WeakSet<Client>();
  const freshClient: typeof createWebClient = input => {
    const client = createClient(input);
    if (clients.has(client)) throw new TypeError("Native webhook Client reuse refused");
    clients.add(client);
    return client;
  };
  const fresh = (started: number) => {
    const elapsed = now()-started;
    return Number.isFinite(started) && Number.isFinite(elapsed) && elapsed >= 0 && elapsed <= 15_000;
  };

  return Object.freeze({
    async discover(candidate: unknown, evidence: unknown) {
      try {
        const started = now();
        if (!marker(evidence) || !exact(candidate,["requestId","ref","commentId"]) ||
            !uuid(candidate.requestId) || !uuid(candidate.ref) || !comment(candidate.commentId)) return null;
        const publication = Object.freeze({ requestId: candidate.requestId, ref: candidate.ref, commentId: candidate.commentId });
        const proof = Object.freeze({ kind: "request" as const, ...publication });
        if (await verify(proof,evidence) !== true || !fresh(started)) return null;
        const args = [publication.requestId, publication.ref, reserved, tools, binding.ownerUserId] as const;
        const db = freshClient(connection);
        let scope: NativeLedgerScope | null;
        try {
          await db.connect();
          const lifecycle = new AuthLifecycleTransaction(db);
          scope = await lifecycle.run(async () => {
            const isolated = await db.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
            if (isolated.command !== "SET") throw new Error("Webhook discovery isolation unavailable");
            const reply = await db.query<NativeLedgerScope>(discoverySql,[...args]);
            const row = reply.rows[0];
            if (reply.command !== "SELECT" || reply.rowCount !== 1 || reply.rows.length !== 1 ||
                !exact(row,["grantId","userId","sessionId"]) || !identity(row.grantId) ||
                !identity(row.sessionId) || !identity(row.userId) || !isBoundOwner(row.userId,binding.ownerUserId)) return null;
            return Object.freeze({ grantId: row.grantId, userId: row.userId, sessionId: row.sessionId });
          });
        } finally { bestEffortDiscardClient(db); }
        if (!scope || !fresh(started)) return null;
        const original = scope;
        const host = createForumControlNativeLedgerHost({ enabled: true, connectionString: connection,
          siteOrigin, binding, admittedScope: original, createClient: freshClient });
        if (!host) return null;
        let used = false;
        return Object.freeze({
          scope: original, publication, evidence,
          transact: host.transact,
          async lockForClaim(client: Client, expected: unknown): Promise<NativeLedgerScope | null> {
            if (used || !fresh(started) || !exact(expected,["grantId","userId","sessionId"]) ||
                expected.grantId !== original.grantId || expected.userId !== original.userId ||
                expected.sessionId !== original.sessionId) return null;
            used = true;
            const locked = await host.lockGrant(client,original);
            if (locked?.grantId !== original.grantId || locked.userId !== original.userId ||
                locked.sessionId !== original.sessionId || !host.assertOwningRelease(client,original) || !fresh(started)) return null;
            // Same Client, transaction and scope as native account/session/grant
            // locks. Check the mutable row again and keep its lock until claim.
            const reply = await client.query<{ id: string }>(lockedRecheckSql,[...args,original.grantId,original.sessionId]);
            return reply.command === "SELECT" && reply.rowCount === 1 && reply.rows.length === 1 &&
              reply.rows[0]?.id === publication.requestId && fresh(started) ? original : null;
          },
        });
      } catch { return null; }
    },
  });
}
