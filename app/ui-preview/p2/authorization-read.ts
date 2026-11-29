import {
  isPermissionKey, PERMISSION_CATALOG, type PermissionKey,
} from "../../authorization/catalog";
import { ownerAwareEffectivePermissions, isBoundOwner } from "../../authorization/owner";
import {
  InvalidAuthorizationInputError, AuthorizationNotFoundError,
} from "../../../db/authorization-error";
import type {
  AuthorizationManagementCapability, PermissionResolver,
} from "../../../db/authorization-service";
import { BLOCK_MANAGE_PRIVILEGED_PERMISSION } from "../../../db/user-measure-authority";
import type { AuthorizationManagementState, AuthorizationUserManagementState, AuthorizationUserSummary, UserAuthorization } from "../../../db/authorization-repository";
import type { PreviewRawBaseline, PreviewRoleId } from "./raw-baseline";

const builtInRoles = {
  user: { id: "builtin-user", slug: "user", displayName: "User", isSystem: true },
  moderator: { id: "builtin-moderator", slug: "moderator", displayName: "Moderator", isSystem: true },
  admin: { id: "builtin-admin", slug: "admin", displayName: "Administrator", isSystem: true },
} as const satisfies Record<PreviewRoleId, UserAuthorization["role"]>;

export class P2AuthorizationManagementNotConfiguredError extends Error {
  constructor(method: string) {
    super("P2 authorization management not configured: " + method);
    this.name = "P2AuthorizationManagementNotConfiguredError";
  }
}

/** Only the identity fields needed by the canonical management read. */
export type P2AuthorizationIdentity = Pick<AuthorizationUserSummary, "id" | "name" | "email">;

/**
 * B8a/B8b1/B8b2 share the original permission resolution and read snapshots.
 * Other management operations fail explicitly until their bounded slices.
 */
export function createP2AuthorizationReadCapability(
  baseline: PreviewRawBaseline,
  transientUsers: () => readonly P2AuthorizationIdentity[] = () => [],
): AuthorizationManagementCapability {
  function readUsers(): P2AuthorizationIdentity[] {
    const users = [...baseline.users.map(({ identity }) => identity), ...transientUsers()]
      .map(({ id, name, email }) => ({ id, name, email }));
    if (new Set(users.map(user => user.id)).size !== users.length) {
      throw new Error("P2 duplicate authorization user identity");
    }
    return users;
  }

  function validateUserId(userId: string): void {
    if (typeof userId !== "string" || userId.trim().length === 0) {
      throw new InvalidAuthorizationInputError("user id must not be blank");
    }
  }

  function readRoleEntries() {
    return baseline.roles.map(raw => ({ role: { ...builtInRoles[raw.id] }, grants: raw.grants }))
      .sort((a, b) => Number(b.role.isSystem) - Number(a.role.isSystem) || a.role.slug.localeCompare(b.role.slug));
  }

  function resolveUser(userId: string, users = readUsers()): UserAuthorization {
    if (!users.some(user => user.id === userId)) {
      throw new AuthorizationNotFoundError("user does not exist");
    }
    const assignment = baseline.assignments.find((item) => item.userId === userId);
    const roleId = assignment?.roleId ?? "user";
    const role = baseline.roles.find((item) => item.id === roleId);
    if (!role) throw new AuthorizationNotFoundError("assigned role is missing");
    const grants = [...role.grants].sort();
    const overrides: UserAuthorization["overrides"] = {};
    const effective = new Set<PermissionKey>(grants);
    for (const override of baseline.overrides.filter(item => item.userId === userId)
      .sort((a, b) => a.permission.localeCompare(b.permission))) {
      if (override.effect === "inherit") continue;
      overrides[override.permission] = override.effect;
      if (override.effect === "deny") effective.delete(override.permission);
      else if (override.effect === "allow") effective.add(override.permission);
      else throw new Error("P2 invalid permission override effect");
    }
    const bound = isBoundOwner(userId, baseline.ownerUserId);
    return {
      role: { ...builtInRoles[roleId] },
      explicitAssignment: assignment !== undefined,
      grants,
      overrides,
      effectivePermissions: ownerAwareEffectivePermissions(userId, baseline.ownerUserId, effective),
      ...(bound ? { authoritySource: "owner" as const } : {}),
    };
  }

  const read: Pick<AuthorizationManagementCapability, "forUser" | "readManagementState" | "readUserManagementState"> = {
    async readManagementState(): Promise<AuthorizationManagementState> {
      // All raw reads and projections happen synchronously in this one call;
      // no cached management result or await between role and user snapshots.
      const users = readUsers();
      const roles = readRoleEntries().map(({ role, grants }) => ({ ...role, grants: [...grants].sort() }));
      return {
        roles,
        users: users.sort((a, b) => a.name.localeCompare(b.name) || a.email.localeCompare(b.email) || a.id.localeCompare(b.id))
          .map(user => {
            const authorization = resolveUser(user.id, users);
            return { ...user, role: { ...authorization.role },
              explicitAssignment: authorization.explicitAssignment, authorization };
          }),
      };
    },
    async readUserManagementState(userId: string): Promise<AuthorizationUserManagementState> {
      validateUserId(userId);
      // One synchronous snapshot; role choices deliberately omit all grants.
      // Only the target's own authorization and raw elevated-role membership
      // are exposed, not the bulk user/role-grant directory.
      const authorization = resolveUser(userId);
      const entries = readRoleEntries();
      return {
        userId,
        roles: entries.map(({ role }) => role),
        elevatedRoleIds: entries.filter(({ grants }) => grants.includes(BLOCK_MANAGE_PRIVILEGED_PERMISSION))
          .map(({ role }) => role.id),
        authorization,
      };
    },
    forUser(userId: string): PermissionResolver {
      validateUserId(userId);
      // Production resolve() is consistent per handle; has() checks current
      // server-side authorization state on every call.
      let cached: Promise<UserAuthorization> | undefined;
      return {
        resolve() {
          cached ??= Promise.resolve().then(() => resolveUser(userId));
          return cached;
        },
        async has(permission: PermissionKey) {
          if (!isPermissionKey(permission)) {
            throw new InvalidAuthorizationInputError("permission must be a known catalog key");
          }
          if (!readUsers().some(user => user.id === userId)) return false;
          if (isBoundOwner(userId, baseline.ownerUserId)) {
            return PERMISSION_CATALOG.includes(permission);
          }
          const assignment = baseline.assignments.find((item) => item.userId === userId);
          const role = baseline.roles.find((item) => item.id === (assignment?.roleId ?? "user"));
          if (!role) throw new AuthorizationNotFoundError("assigned role is missing");
          const override = baseline.overrides.find((item) =>
            item.userId === userId && item.permission === permission);
          if (override?.effect === "deny") return false;
          if (override?.effect === "allow") return true;
          if (override && override.effect !== "inherit") {
            throw new Error("P2 invalid permission override effect");
          }
          return role.grants.includes(permission);
        },
      };
    },
  };

  return new Proxy(read as AuthorizationManagementCapability, {
    get(target, property, receiver) {
      if (property === "forUser" || property === "readManagementState" || property === "readUserManagementState") return Reflect.get(target, property, receiver);
      if (typeof property === "symbol") return Reflect.get(target, property, receiver);
      throw new P2AuthorizationManagementNotConfiguredError(property);
    },
  });
}
