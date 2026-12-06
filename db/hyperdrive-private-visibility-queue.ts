import { drizzle } from "drizzle-orm/node-postgres";
import { DrizzleForumRepository, type VisibilityPreparation } from "./forum-repository";
import { AuthorizationUnavailableError, type AuthorizationCapability } from "./authorization-service";
import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";
import {
  HiddenQueueForbiddenError, HiddenQueueUnavailableError,
  PostgresHiddenQueueReader, type HiddenQueueReader, type HiddenInspection, type HiddenInspectionTarget,
} from "./private-visibility-queue";
import { createWebPool, bestEffortDiscardClient, isPostgresConnectionTimeout, isPostgresQueryTimeout } from "./postgres-deadlines";

/**
 * Every call obtains a fresh bounded PostgreSQL connection. The provided
 * authorization is already AP-10-filtered by the per-request Worker context.
 * Only proven dependency failures become a typed unavailable result.
 */
export function createHyperdriveHiddenQueue(
  connectionString: string, authorization: AuthorizationCapability,
): HiddenQueueReader & {
  prepareVisibility(actorId: string, target: HiddenInspectionTarget): Promise<{ item: HiddenInspection; state: VisibilityPreparation } | undefined>;
} {
  async function read<T>(work: (reader: PostgresHiddenQueueReader, pool: ReturnType<typeof createWebPool>) => Promise<T>): Promise<T> {
    const pool = createWebPool(connectionString);
    try {
      return await work(new PostgresHiddenQueueReader(pool, authorization), pool);
    } catch (error) {
      if (error instanceof HiddenQueueForbiddenError || error instanceof HiddenQueueUnavailableError) throw error;
      let current: unknown = error;
      const seen = new Set<unknown>();
      for (let depth = 0; depth < 16 && current && typeof current === "object" && !seen.has(current); depth++) {
        seen.add(current);
        if (current instanceof AuthorizationUnavailableError || isPostgresAvailabilityFailure(current) ||
            isPostgresConnectionTimeout(current) || isPostgresQueryTimeout(current)) throw new HiddenQueueUnavailableError({ cause: error });
        current = (current as { cause?: unknown }).cause;
      }
      throw error;
    } finally { bestEffortDiscardClient(pool); }
  }
  return {
    list: (actorId, query) => read(reader => reader.list(actorId, query)),
    inspect: (actorId, target) => read(reader => reader.inspect(actorId, target)),
    // Private preparation uses the existing admission and audit invariant,
    // then a native repeatable-read metadata snapshot. The caller compares
    // both observations before publishing an immutable step.
    prepareVisibility: (actorId, target) => read(async (reader, pool) => {
      const item = await reader.inspect(actorId, target);
      if (!item) return undefined;
      const state = await new DrizzleForumRepository(drizzle(pool)).readVisibilityPreparation(
        target.topicId, target.kind === "post" ? target.postId : null);
      return state ? { item, state } : undefined;
    }),
    revisions: (actorId, target, before, revisionId) => read(reader => reader.revisions(actorId, target, before, revisionId)),
    attachment: (actorId, topicId, postId, attachmentId) => read(reader => reader.attachment(actorId, topicId, postId, attachmentId)),
  };
}
