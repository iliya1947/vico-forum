// Draft-only native ledger callbacks. No route, env lookup, OAuth exchange or network activation.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Client } from "pg";
import { AuthLifecycleTransaction } from "../auth/lifecycle-transaction.server";
import { isBoundOwner } from "../authorization/owner";
import { bestEffortDiscardClient, createWebClient } from "../../db/postgres-deadlines";
import { type ForumControlOAuthConfig, validateForumControlOAuthConfig } from "./oauth-provider.server";
import { requireLockedForumControlGrant } from "./delegation-admission.server";
import { loadForumControlGrant, requireRegisteredClientResource } from "./delegation-store.server";
import { forumControlReadScope } from "./oauth-read-scope";
import { createComplaintReleaseAuthorization } from "./complaint-release-authorization.server";
import { createNativeComplaintTaskReprojector } from "./complaint-task-reprojection.server";

type PinnedComplaintTaskPlanner = Parameters<typeof createNativeComplaintTaskReprojector>[0]["planner"];
export type NativeLedgerScope = Readonly<{ grantId: string; userId: string; sessionId: string }>;
interface NativeLedgerHostOptions {
  readonly enabled?: boolean;
  readonly connectionString?: string;
  readonly siteOrigin?: string;
  readonly binding?: ForumControlOAuthConfig;
  /** Trusted originating native authorization only; never tool or header fields. */
  readonly admittedScope?: NativeLedgerScope;
  /** Trusted closure of the pinned pure single-Complaint planner and exact validator. */
  readonly pinnedComplaintTaskPlanner?: PinnedComplaintTaskPlanner;
  /** Trusted fresh unconnected native Client factory. Injection is only for checks. */
  readonly createClient?: typeof createWebClient;
}

const keys = ["grantId", "userId", "sessionId"] as const;
const identity = (x: unknown): x is string => typeof x === "string" && x.length > 0 &&
  x.length <= 512 && x.trim() === x;
function exactScope(value: unknown): value is NativeLedgerScope {
  if (value === null || typeof value !== "object" ||
      Object.getPrototypeOf(value) !== Object.prototype || Object.keys(value).length !== keys.length) return false;
  return keys.every(key => Object.hasOwn(value, key) && identity((value as Record<string, unknown>)[key]));
}

interface OwningFrame {
  readonly client: Client;
  readonly lifecycle: AuthLifecycleTransaction;
  readonly release: ReturnType<typeof createComplaintReleaseAuthorization>;
  readonly task?: ReturnType<typeof createNativeComplaintTaskReprojector>;
  ready: boolean;
  granted: boolean;
}

/**
 * The owner captures a currently admitted native tuple or the identical original
 * tuple recovered by a trusted, provenance-bound webhook resolver. This is NOT
 * inbound OAuth/bearer validation or webhook lookup; neither may be skipped.
 * No config comes from a Request. Never reuse this host for another scope.
 */
export function createForumControlNativeLedgerHost({
  enabled = false, connectionString, siteOrigin, binding: config, admittedScope,
  createClient = createWebClient, pinnedComplaintTaskPlanner,
}: NativeLedgerHostOptions = {}) {
  if (enabled === false) return null;
  if (enabled !== true || typeof createClient !== "function" ||
      (pinnedComplaintTaskPlanner !== undefined && typeof pinnedComplaintTaskPlanner !== "function") || !identity(connectionString) ||
      !identity(siteOrigin) || !config || !exactScope(admittedScope)) throw new TypeError("Incomplete native ledger configuration");
  const origin = new URL(siteOrigin);
  if (origin.protocol !== "https:" || origin.origin !== siteOrigin)
    throw new TypeError("Invalid native ledger origin");
  const binding = Object.freeze({ ...config });
  validateForumControlOAuthConfig(binding, siteOrigin);
  if (!isBoundOwner(admittedScope.userId, binding.ownerUserId) ||
      !/^[1-9][0-9]{0,19}$/u.test(binding.repositoryId)) throw new TypeError("Invalid native ledger binding");
  const scope = Object.freeze({ grantId: admittedScope.grantId, userId: admittedScope.userId,
    sessionId: admittedScope.sessionId });
  const connection = connectionString;
  const frames = new AsyncLocalStorage<OwningFrame>();
  const issued = new WeakSet<Client>();
  const same = (value: unknown) => exactScope(value) &&
    keys.every(key => value[key] === scope[key]);

  function owning(db: Client, expected: unknown): OwningFrame | undefined {
    const frame = frames.getStore();
    if (!frame?.ready || frame.client !== db || !same(expected)) return undefined;
    try {
      frame.lifecycle.assertConnection(db);
      return frame.lifecycle.ownsCurrentWork() ? frame : undefined;
    } catch { return undefined; }
  }

  return Object.freeze({
    async transact<T>(work: (db: Client) => Promise<T>): Promise<T> {
      if (frames.getStore() !== undefined || typeof work !== "function")
        throw new TypeError("Ledger transaction reentry refused");
      const client = createClient(connection);
      if (issued.has(client)) throw new TypeError("Native ledger connection reuse refused");
      issued.add(client);
      const lifecycle = new AuthLifecycleTransaction(client);
      const frame: OwningFrame = { client, lifecycle, ready: false, granted: false,
        release: createComplaintReleaseAuthorization({ client, lifecycle, binding }),
        ...(pinnedComplaintTaskPlanner ? { task: createNativeComplaintTaskReprojector({ client, lifecycle,
          ownerUserId: binding.ownerUserId, planner: pinnedComplaintTaskPlanner }) } : {}) };
      try {
        return await frames.run(frame, async () => {
          await client.connect();
          return lifecycle.run(async () => {
            // The native owner applies only SET LOCAL limits before this point.
            // Set isolation before work, any query acquiring a snapshot, or any lock.
            const isolated = await client.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");
            if (isolated.command !== "SET") throw new Error("Ledger isolation unavailable");
            frame.ready = true;
            try { return await work(client); }
            finally { frame.ready = false; frame.granted = false; }
          });
        });
      } finally {
        // No reuse, retry, cleanup queries or success handoff on uncertain COMMIT.
        bestEffortDiscardClient(client);
      }
    },

    async lockGrant(db: Client, expected: unknown): Promise<NativeLedgerScope | null> {
      const frame = owning(db, expected);
      if (!frame) return null;
      frame.granted = false;
      // Track a failed nested admission so a caught denial cannot commit.
      return frame.lifecycle.run(async () => {
        await requireLockedForumControlGrant(db, frame.lifecycle, binding, scope.grantId,
          { userId: scope.userId, sessionId: scope.sessionId },
          (client, id) => loadForumControlGrant(client, id, true), forumControlReadScope);
        await requireRegisteredClientResource(db, binding, true);
        frame.granted = true;
        return scope;
      });
    },

    assertOwningRelease(db: Client, expected: unknown): boolean {
      return owning(db, expected)?.granted === true;
    },
    // This assertion concerns this host lineage only. Trusted composition must
    // not wrap external proof routines inside an unrelated DB transaction.
    assertOutsideTransaction(): boolean { return frames.getStore() === undefined; },

    // Only the verified dependency coordinator may call this. Ordinary direct
    // authorization still uses the unchanged native direct release checker.
    async reprojectCurrent(db: Client, expected: unknown, graph: unknown): Promise<boolean> {
      const frame = owning(db, expected);
      if (!frame?.granted || !frame.task) return false;
      return await frame.task(db, scope, graph) === true && owning(db, scope) === frame && frame.granted;
    },

    async authorizeProjection(db: Client, expected: unknown, snapshot: unknown): Promise<boolean> {
      const frame = owning(db, expected);
      if (!frame?.granted) return false;
      // Native re-projection has the exact Client/lifecycle/binding for this frame.
      return frame.release(db, scope, snapshot);
    },
  });
}
