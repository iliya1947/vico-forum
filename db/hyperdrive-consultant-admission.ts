import type { AuthSession } from "../app/auth/request-context";
import type { Client } from "pg";
import { assertActiveAccount, AccountStateUnavailableError } from "./account-state";
import { bestEffortDiscardClient, createWebClient, isPostgresConnectionTimeout, isPostgresQueryTimeout } from "./postgres-deadlines";
import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";

/** Reuse the native read-only AccountState guard on the current web database.
 * No actor, session credential or account data is returned. No write admission. */
export function createHyperdriveConsultantAdmission(connectionString: string, clientFactory = createWebClient) {
  return async (actorId: string): Promise<void> => {
    const client = clientFactory(connectionString);
    try {
      await client.connect();
      await assertActiveAccount(client, actorId);
    } catch (error) {
      if (error instanceof AccountStateUnavailableError || isPostgresAvailabilityFailure(error)
        || isPostgresConnectionTimeout(error) || isPostgresQueryTimeout(error)) {
        throw new AccountStateUnavailableError({ cause: error });
      }
      throw error;
    } finally { bestEffortDiscardClient(client); }
  };
}

/** Read-only late gate on the cache-disabled web binding. The request was
 * authenticated before routing. Check the same persisted credential and actor,
 * not a replacement session or the original in-memory snapshot. */
export function createHyperdriveConsultantSessionFreshness(connectionString: string, clientFactory = createWebClient) {
  return async (session: AuthSession): Promise<boolean> => {
    if (!session.user.id || session.session.userId !== session.user.id || !session.session.id || !session.session.token) return false;
    const client = clientFactory(connectionString);
    try {
      await client.connect();
      return await persistedConsultantSessionCurrent(client, session);
    } catch (error) {
      if (isPostgresAvailabilityFailure(error) || isPostgresConnectionTimeout(error) || isPostgresQueryTimeout(error)) {
        throw new AccountStateUnavailableError({ cause: error });
      }
      throw error;
    } finally { bestEffortDiscardClient(client); }
  };
}

/** The same credential predicate, usable inside the final output snapshot. */
export async function persistedConsultantSessionCurrent(database: Pick<Client, "query">, session: AuthSession): Promise<boolean> {
  if (!session.user.id || session.session.userId !== session.user.id || !session.session.id || !session.session.token) return false;
  const result = await database.query<{ valid: boolean }>(
    `select exists (select 1 from "session" s join "user" u on u.id=s.user_id
      where s.id=$1 and s.user_id=$2 and s.token=$3 and u.deactivated_at is null
      and s.expires_at > timezone('UTC',clock_timestamp())) as valid`,
    [session.session.id, session.user.id, session.session.token]);
  return result.rows[0]?.valid === true;
}
