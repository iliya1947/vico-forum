import { PostgresAdminHistoryReader, type AdminHistoryReader } from "./admin-history";
import { createWebPool, bestEffortDiscardClient, isPostgresConnectionTimeout, isPostgresQueryTimeout } from "./postgres-deadlines";
import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";
export class AdminHistoryUnavailableError extends Error {}
export function createHyperdriveAdminHistory(connectionString: string): AdminHistoryReader &
  Pick<PostgresAdminHistoryReader, "authorizationPosition"> {
  async function run<T>(operation: (reader: PostgresAdminHistoryReader) => Promise<T>): Promise<T> {
    const pool = createWebPool(connectionString);
    try { return await operation(new PostgresAdminHistoryReader(pool)); }
    catch (error) {
      if (isPostgresAvailabilityFailure(error) || isPostgresConnectionTimeout(error) || isPostgresQueryTimeout(error)) {
        throw new AdminHistoryUnavailableError("History unavailable", { cause: error });
      }
      throw error;
    } finally { bestEffortDiscardClient(pool); }
  }
  return {
    read: (cursor, limit) => run(reader => reader.read(cursor, limit)),
    authorizationPosition: () => run(reader => reader.authorizationPosition()),
  };
}
