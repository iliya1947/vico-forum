import { drizzle } from "drizzle-orm/node-postgres";
import type { Pool, PoolClient } from "pg";
import type { AuthSession } from "../app/auth/request-context";
import type { UserMeasureRestrictionId } from "../app/admin/user-measure-restrictions";
import { assertActiveAccount, AccountInactiveError, AccountStateUnavailableError } from "./account-state";
import { PostgresAuthorizationRepository, type UserAuthorization } from "./authorization-repository";
import { DrizzleForumRepository, type ForumReader } from "./forum-repository";
import { readPublicRetrievalSources, type PublicRetrievalSource, type RetrievalScope } from "./forum-retrieval-source";
import { persistedConsultantSessionCurrent } from "./hyperdrive-consultant-admission";
import { applyForumAdministrativeRestrictions, readForumAdministrativeRestriction } from "./user-measure-admin-forum";
import { readActiveUserMeasureRestrictions } from "./user-measure-read";
import { bestEffortDiscardClient, createWebPool, isPostgresConnectionTimeout, isPostgresQueryTimeout } from "./postgres-deadlines";
import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";

export interface ForumOutputSnapshot {
  readonly authorization: UserAuthorization;
  readonly restrictions: ReadonlySet<UserMeasureRestrictionId>;
  readonly reader: Pick<ForumReader, "readTopicPage" | "readSection" | "readCategory" | "readHomepage" | "searchHelpSolutionsSimilar" | "readTopicWatch" | "readTopicBookmark" | "readTags">;
  publicSources(ids: readonly string[], scope?: RetrievalScope): Promise<readonly PublicRetrievalSource[]>;
}
export type ForumOutputBoundary = <T>(session: AuthSession,
  read: (snapshot: ForumOutputSnapshot) => Promise<T>) => Promise<T>;

/** Final authoritative validation for an operation: after its earlier gates,
 * before physical inference egress, or after inference/admission close before
 * HTTP output. Session, native RBAC/AP-10 and resources share ONE fresh MVCC
 * snapshot. No inference, external I/O, ledger writes or request-local caches.
 * Nested native readers use savepoints of this read-only transaction. The
 * unavoidable boundary is this snapshot -> commit/serialization/network; no
 * later unrelated DB gate may authorize already-materialized output.
 */
export function createHyperdriveForumOutputBoundary(connection: string, ownerUserId?: string,
  poolFactory: (connection: string) => Pool = createWebPool): ForumOutputBoundary {
  return async (session, read) => {
    const pool = poolFactory(connection);
    let client: PoolClient | undefined;
    try {
      const current = client = await pool.connect();
      return await drizzle(current).transaction(async tx => {
        await assertActiveAccount(current, session.user.id);
        if (!await persistedConsultantSessionCurrent(current, session)) throw new AccountInactiveError();
        const raw = await new PostgresAuthorizationRepository(pool, ownerUserId).resolveUser(session.user.id, current);
        const authorization = await applyForumAdministrativeRestrictions(raw, session.user.id, ownerUserId,
          (family, level) => readForumAdministrativeRestriction(tx, session.user.id, family, level));
        const restrictions = new Set(await readActiveUserMeasureRestrictions(current, session.user.id, ownerUserId));
        const repository = new DrizzleForumRepository(tx);
        return read({ authorization, restrictions,
          reader: {
            readTopicWatch: (actor, id) => repository.readTopicWatch(actor, id),
            readTopicBookmark: (actor, id) => repository.readTopicBookmark(actor, id),
            readTopicPage: id => repository.readTopicPage(id),
            readSection: id => repository.readSection(id),
            readCategory: (id, limit) => repository.readCategory(id, limit),
            readHomepage: () => repository.readHomepage(),
            readTags: limit => repository.readTags(limit),
            searchHelpSolutionsSimilar: (query, limit) => repository.searchHelpSolutionsSimilar(query, limit),
          },
          publicSources: (ids, scope) => readPublicRetrievalSources(tx, ids, scope),
        });
      }, { isolationLevel: "repeatable read", accessMode: "read only" });
    } catch (error) {
      if (isPostgresAvailabilityFailure(error) || isPostgresConnectionTimeout(error) || isPostgresQueryTimeout(error)) {
        throw new AccountStateUnavailableError({ cause: error });
      }
      throw error;
    } finally {
      client?.release();
      bestEffortDiscardClient(pool);
    }
  };
}
