import type { Client } from "pg";
import type { AuthLifecycleTransaction } from "../app/auth/lifecycle-transaction.server";
import type { AuthSession } from "../app/auth/request-context";
import { isBoundOwner } from "../app/authorization/owner";
import {
  AccountInactiveError, AccountMissingError, assertActiveAccount, assertActiveAccountForMutation,
} from "./account-state";

type Connection = Pick<Client, "query">;

/** Native identity reference only; this is not an OAuth grant or a command confirmation. */
export interface NativeForumOwnerSession {
  readonly userId: string;
  readonly sessionId: string;
}

export class NativeForumOwnerSessionDenied extends Error {
  constructor() {
    super("Forum Owner session unavailable");
    this.name = "NativeForumOwnerSessionDenied";
  }
}

function requireBoundOwner(ownerBinding: unknown, identity: NativeForumOwnerSession): void {
  if (!isBoundOwner(identity.userId, ownerBinding) || typeof identity.sessionId !== "string" ||
      !identity.sessionId || identity.sessionId.trim() !== identity.sessionId) {
    throw new NativeForumOwnerSessionDenied();
  }
}

async function requireLiveSession(
  connection: Connection, identity: NativeForumOwnerSession, lock: boolean,
): Promise<void> {
  try {
    if (lock) await assertActiveAccountForMutation(connection, identity.userId);
    else await assertActiveAccount(connection, identity.userId);
  } catch (error) {
    if (error instanceof AccountInactiveError || error instanceof AccountMissingError) {
      throw new NativeForumOwnerSessionDenied();
    }
    throw error;
  }
  // Better Auth's existing session.expires_at is a UTC timestamp without time zone.
  // Native sign-out/revoke deletes this row. A replacement session does not qualify.
  const result = await connection.query<{ id: string }>(
    'select id from "session" where id = $1 and user_id = $2 ' +
    "and expires_at > timezone('UTC', clock_timestamp())" + (lock ? " for update" : ""),
    [identity.sessionId, identity.userId],
  );
  if (result.rows.length !== 1 || result.rows[0]?.id !== identity.sessionId) {
    throw new NativeForumOwnerSessionDenied();
  }
}

/** Use only a session resolved by native Better Auth. This read does not authorize a write. */
export async function readNativeForumOwnerSession(
  connection: Connection, ownerBinding: unknown, session: AuthSession | null,
): Promise<NativeForumOwnerSession> {
  if (!session || session.user.id !== session.session.userId) throw new NativeForumOwnerSessionDenied();
  const identity = Object.freeze({ userId: session.user.id, sessionId: session.session.id });
  requireBoundOwner(ownerBinding, identity);
  await requireLiveSession(connection, identity, false);
  return identity;
}

/**
 * Recheck the exact server-resolved identity immediately before a native operation.
 * Account then session locks stay on the same transaction through the effect.
 * Callers must separately lock/check the native delegation and require confirmation.
 */
export async function lockNativeForumOwnerSession(
  connection: Connection, lifecycle: AuthLifecycleTransaction, ownerBinding: unknown,
  identity: NativeForumOwnerSession,
): Promise<void> {
  lifecycle.assertConnection(connection);
  if (!lifecycle.ownsCurrentWork()) throw new NativeForumOwnerSessionDenied();
  // A caught nested denial must still prevent the owning transaction from committing.
  await lifecycle.run(async () => {
    requireBoundOwner(ownerBinding, identity);
    await requireLiveSession(connection, identity, true);
  });
}
