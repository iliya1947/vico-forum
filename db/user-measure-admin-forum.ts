import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import type { Pool } from "pg";
import type { PermissionKey } from "../app/authorization/catalog";
import type { AuthorizationManagementCapability } from "./authorization-service";
import { AuthorizationUnavailableError } from "./authorization-service";
import { createHyperdriveAuthorization } from "./hyperdrive-authorization";
import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";
import {
  bestEffortDiscardClient, createWebPool, isPostgresConnectionTimeout, isPostgresQueryTimeout,
} from "./postgres-deadlines";
import { rawUserMeasureAuthorityLevel, rawUserMeasurePermissions } from "./user-measure-authority";
import { isBoundOwner } from "../app/authorization/owner";
import type { UserAuthorization } from "./authorization-repository";

const FORUM_ADMIN_PERMISSIONS = new Set<PermissionKey>([
  "forum.topic.pin", "forum.topic.close", "forum.content.visibility.manage", "forum.structure.manage", "forum.topic.move", "forum.solution.manageAny",
  "forum.helpNeedsDetails.manage", "forum.helpDuplicate.manage",
  "forum.sourceLocale.correctAny", "forum.post.history.read",
]);

const COMPLAINT_ADMIN_PERMISSIONS = new Set<PermissionKey>([
  "forum.complaint.review", "forum.complaint.appeal.review",
  "forum.complaint.priority.manage", "forum.complaint.reporterIdentity.read",
]);

type RestrictedFamily = "admin.forum" | "admin.complaints" | "admin.security" | "admin.usersAccess";
function familyFor(permission: PermissionKey): RestrictedFamily | null {
  if (FORUM_ADMIN_PERMISSIONS.has(permission)) return "admin.forum";
  if (COMPLAINT_ADMIN_PERMISSIONS.has(permission)) return "admin.complaints";
  if (permission === "forum.attachmentSecurity.read") return "admin.security";
  if (permission === "admin.users.read" || permission === "admin.history.read" ||
      permission === "access.authorization.manage" ||
      permission === "admin.users.blocks.manage" ||
      permission === "admin.users.blocks.managePrivileged") return "admin.usersAccess";
  return null;
}

type PoolFactory = (connectionString: string) => Pool;

/** Native effective-permission projection; also used by the final output
 * snapshot so that it never creates a second RBAC or sanction policy. */
export async function applyForumAdministrativeRestrictions(snapshot: UserAuthorization, actorId: string,
  ownerUserId: string | undefined, restricted: (family: RestrictedFamily, rawLevel: number) => Promise<boolean>): Promise<UserAuthorization> {
  if (isBoundOwner(actorId, ownerUserId)) return snapshot;
  const rawLevel = rawUserMeasureAuthorityLevel(actorId, rawUserMeasurePermissions(snapshot), ownerUserId ?? "");
  const families = [...new Set(snapshot.effectivePermissions.map(familyFor)
    .filter((family): family is RestrictedFamily => family !== null))];
  const denied = new Set((await Promise.all(families.map(async family =>
    (await restricted(family, rawLevel)) ? family : null)))
    .filter((family): family is RestrictedFamily => family !== null));
  if (!denied.size) return snapshot;
  return { ...snapshot, effectivePermissions: snapshot.effectivePermissions.filter(permission => {
    const family = familyFor(permission);
    return family === null || !denied.has(family);
  }) };
}

export async function readForumAdministrativeRestriction(database: Pick<NodePgDatabase, "execute">,
  actorId: string, family: RestrictedFamily, rawTargetLevel: number): Promise<boolean> {
  const result = await database.execute<{ restricted: boolean }>(sql`
    select exists (
      select 1 from user_measures measure
      join user_measure_restrictions child on child.measure_id=measure.id
      where measure.target_user_id=${actorId}
        and child.restriction_key=${family} and child.enabled=true
        and measure.lifted_at is null
        and (measure.expires_at is null or measure.expires_at>clock_timestamp())
        and measure.issuer_authority_floor>${rawTargetLevel}
    ) as restricted
  `);
  return result.rows[0]?.restricted === true;
}

/**
 * Request-local Forum/Complaints/Security/Users action view. Raw role grants, overrides and
 * management/authority methods are untouched. Each Worker request creates a
 * new wrapper and checks current database state, with no cross-request cache.
 */
export function withForumAdministrativeRestrictions(
  raw: AuthorizationManagementCapability,
  connectionString: string,
  poolFactory: PoolFactory = createWebPool,
  ownerUserId?: string,
): AuthorizationManagementCapability {
  const blocked = new Map<string, Promise<boolean>>();
  function isRestricted(actorId: string, family: RestrictedFamily, rawTargetLevel: number): Promise<boolean> {
    const key = family + ":" + actorId + ":" + rawTargetLevel;
    let current = blocked.get(key);
    if (!current) {
      current = (async () => {
        const pool = poolFactory(connectionString);
        try {
          return await drizzle(pool).transaction(async tx => {
            // A saved administrative restriction cannot suppress permissions after the
            // target's newly granted raw authority reaches the issuer's recorded floor.
            // This check reads current RBAC independently of effective sanctions.
            return readForumAdministrativeRestriction(tx, actorId, family, rawTargetLevel);
          });
        } catch (error) {
          if (
            isPostgresAvailabilityFailure(error)
            || isPostgresConnectionTimeout(error)
            || isPostgresQueryTimeout(error)
          ) throw new AuthorizationUnavailableError({ cause: error });
          throw error;
        } finally {
          bestEffortDiscardClient(pool);
        }
      })();
      blocked.set(key, current);
    }
    return current;
  }
  return {
    ...raw,
    forUser(actorId) {
      const resolver = raw.forUser(actorId);
      // Owner's saved measures never suppress his current effective permissions.
      if (isBoundOwner(actorId, ownerUserId)) return resolver;
      return {
        async has(permission) {
          const family = familyFor(permission);
          if (!family) return resolver.has(permission);
          const snapshot = await resolver.resolve();
          if (!snapshot.effectivePermissions.includes(permission)) return false;
          const rawLevel = rawUserMeasureAuthorityLevel(
            actorId, rawUserMeasurePermissions(snapshot), ownerUserId ?? "",
          );
          return !(await isRestricted(actorId, family, rawLevel));
        },
        async resolve() {
          const snapshot = await resolver.resolve();
          return applyForumAdministrativeRestrictions(snapshot, actorId, ownerUserId,
            (family, rawLevel) => isRestricted(actorId, family, rawLevel));
        },
      };
    },
  };
}

/** Separate late reads must not reuse either of the ordinary request-local
 * RBAC or administrative-restriction caches. Preserve the same effective view. */
export function createFreshForumAuthorization(connectionString: string, poolFactory: PoolFactory = createWebPool,
  ownerUserId?: string) {
  return (actorId: string) => withForumAdministrativeRestrictions(
    createHyperdriveAuthorization(connectionString, poolFactory, ownerUserId),
    connectionString, poolFactory, ownerUserId).forUser(actorId).resolve();
}
