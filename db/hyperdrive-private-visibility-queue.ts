import { drizzle } from "drizzle-orm/node-postgres";
import { DrizzleForumRepository, type VisibilityPreparation } from "./forum-repository";
import type { AuthorizationCapability } from "./authorization-service";
import {
  HiddenQueueForbiddenError, HiddenQueueUnavailableError,
  PostgresHiddenQueueReader, type HiddenQueueReader, type HiddenInspection, type HiddenInspectionTarget,
} from "./private-visibility-queue";
import { createWebPool, bestEffortDiscardClient } from "./postgres-deadlines";

/**
 * Every call obtains a fresh bounded PostgreSQL connection. The provided
 * authorization is already AP-10-filtered by the per-request Worker context.
 * Unexpected storage/auth failures never return raw private SQL or source.
 */
export function createHyperdriveHiddenQueue(
  connectionString: string, authorization: AuthorizationCapability,
): HiddenQueueReader & {
  prepareVisibility(actorId: string, target: HiddenInspectionTarget): Promise<{ item: HiddenInspection; state: VisibilityPreparation } | undefined>;
} {
  return {
    async list(actorId, query) {
      const pool = createWebPool(connectionString);
      try {
        return await new PostgresHiddenQueueReader(pool, authorization).list(actorId, query);
      } catch (error) {
        if (error instanceof HiddenQueueForbiddenError) throw error;
        throw new HiddenQueueUnavailableError();
      } finally {
        bestEffortDiscardClient(pool);
      }
    },
    async inspect(actorId, target) {
      const pool = createWebPool(connectionString);
      try {
        return await new PostgresHiddenQueueReader(pool, authorization).inspect(actorId, target);
      } catch (error) {
        if (error instanceof HiddenQueueForbiddenError) throw error;
        throw new HiddenQueueUnavailableError();
      } finally {
        bestEffortDiscardClient(pool);
      }
    },
    // Private preparation uses the existing admission and audit invariant,
    // then a native repeatable-read metadata snapshot. The caller compares
    // both observations before publishing an immutable step.
    async prepareVisibility(actorId, target) {
      const pool = createWebPool(connectionString);
      try {
        const item = await new PostgresHiddenQueueReader(pool, authorization).inspect(actorId, target);
        if (!item) return undefined;
        const state = await new DrizzleForumRepository(drizzle(pool)).readVisibilityPreparation(
          target.topicId, target.kind === "post" ? target.postId : null);
        return state ? { item, state } : undefined;
      } catch (error) {
        if (error instanceof HiddenQueueForbiddenError) throw error;
        throw new HiddenQueueUnavailableError();
      } finally {
        bestEffortDiscardClient(pool);
      }
    },
    async revisions(actorId, target, before, revisionId) {
      const pool = createWebPool(connectionString);
      try {
        return await new PostgresHiddenQueueReader(pool, authorization).revisions(actorId, target, before, revisionId);
      } catch (error) {
        if (error instanceof HiddenQueueForbiddenError) throw error;
        throw new HiddenQueueUnavailableError();
      } finally {
        bestEffortDiscardClient(pool);
      }
    },
    async attachment(actorId, topicId, postId, attachmentId) {
      const pool = createWebPool(connectionString);
      try {
        return await new PostgresHiddenQueueReader(pool, authorization).attachment(actorId, topicId, postId, attachmentId);
      } catch (error) {
        if (error instanceof HiddenQueueForbiddenError) throw error;
        throw new HiddenQueueUnavailableError();
      } finally {
        bestEffortDiscardClient(pool);
      }
    },
  };
}
