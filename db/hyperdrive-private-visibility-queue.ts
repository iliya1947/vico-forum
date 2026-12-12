import { AuthorizationUnavailableError, type AuthorizationCapability } from "./authorization-service";
import { AccountStateUnavailableError } from "./account-state";
import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";
import {
  HiddenQueueUnavailableError, PostgresHiddenQueueReader, type HiddenQueueReader,
} from "./private-visibility-queue";
import {
  createWebPool, bestEffortDiscardClient, isPostgresConnectionTimeout, isPostgresQueryTimeout,
} from "./postgres-deadlines";

/** Each privileged read retains independent authority and a bounded PostgreSQL connection. */
export function createHyperdriveHiddenQueue(
  connectionString: string, authorization: AuthorizationCapability,
): HiddenQueueReader {
  async function read<T>(operation: (reader: PostgresHiddenQueueReader) => Promise<T>) {
    const pool = createWebPool(connectionString);
    try {
      return await operation(new PostgresHiddenQueueReader(pool, authorization));
    } catch (error) {
      if (error instanceof AuthorizationUnavailableError || error instanceof AccountStateUnavailableError ||
          isPostgresAvailabilityFailure(error) || isPostgresConnectionTimeout(error) || isPostgresQueryTimeout(error)) {
        throw new HiddenQueueUnavailableError();
      }
      throw error;
    } finally {
      await bestEffortDiscardClient(pool);
    }
  }
  return {
    list: (actorId, query) => read(reader => reader.list(actorId, query)),
    inspect: (actorId, target) => read(reader => reader.inspect(actorId, target)),
    revisions: (actorId, target, before) => read(reader => reader.revisions(actorId, target, before)),
    attachment: (actorId, topicId, postId, attachmentId) =>
      read(reader => reader.attachment(actorId, topicId, postId, attachmentId)),
  };
}
