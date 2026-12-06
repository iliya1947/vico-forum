import {
  isPermissionKey, type PermissionKey,
} from "../../authorization/catalog";
import { ownerAwareEffectivePermissions, isBoundOwner, canMutateAuthorization } from "../../authorization/owner";
import {
  InvalidAuthorizationInputError, AuthorizationNotFoundError, AuthorizationForbiddenError,
  AuthorizationRoleAssignedError, AuthorizationRoleSlugConflictError, AuthorizationUnavailableError,
} from "../../../db/authorization-error";
import {
  AuthorizationCommandService, text as requiredText,
  type AuthorizationCommandRepository, type AuthorizationManagementCapability, type PermissionResolver,
} from "../../../db/authorization-service";
import { USER_MEASURE_ADMIN_RESTRICTIONS, USER_MEASURE_ADMIN_PERMISSION_FAMILIES, type UserMeasureAdminRestrictionId } from "../../admin/user-measure-restrictions";
import { BLOCK_MANAGE_PRIVILEGED_PERMISSION, rawUserMeasurePermissions } from "../../../db/user-measure-authority";
import { AccountInactiveError, AccountMissingError } from "../../../db/account-state-errors";
import type {
  AuthorizationManagementState, AuthorizationRoleDetails, AuthorizationUserManagementState,
  AuthorizationUserSummary, UserAuthorization,
} from "../../../db/authorization-repository";
import type { AuthorizationHistoryChange } from "../../../db/admin-history";
import type { PreviewRawBaseline, PreviewRoleId, PreviewPermissionOverride } from "./raw-baseline";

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

interface AuthorizationFacts {
  roles: AuthorizationRoleDetails[];
  assignments: { userId: string; roleId: string }[];
  overrides: { userId: string; permission: PermissionKey; effect: PreviewPermissionOverride }[];
}

/** One controller-local overlay, installed only after a successful mutation. */
export function createP2AuthorizationState(baseline: PreviewRawBaseline) {
  let overlay: AuthorizationFacts | undefined;
  const read = (): AuthorizationFacts => overlay ?? {
    roles: baseline.roles.map(raw => ({ ...builtInRoles[raw.id], grants: [...raw.grants] })),
    assignments: baseline.assignments.map(row => ({ userId: row.userId, roleId: builtInRoles[row.roleId]?.id ?? row.roleId })),
    overrides: baseline.overrides.map(row => ({ ...row })),
  };
  return {
    read,
    rawPermissions(userId: string): Set<PermissionKey> {
      const facts = read();
      const assignment = facts.assignments.find(row => row.userId === userId);
      const role = facts.roles.find(row => row.id === (assignment?.roleId ?? builtInRoles.user.id));
      if (!role) throw new Error("P2 raw role missing");
      const overrides: UserAuthorization["overrides"] = {};
      for (const row of facts.overrides) {
        if (row.userId === userId && row.effect !== "inherit") overrides[row.permission] = row.effect;
      }
      return rawUserMeasurePermissions({ grants: role.grants, overrides });
    },
    change(operation: (draft: AuthorizationFacts) => void) {
      const current = read();
      const draft: AuthorizationFacts = {
        roles: current.roles.map(role => ({ ...role, grants: [...role.grants] })),
        assignments: current.assignments.map(row => ({ ...row })),
        overrides: current.overrides.map(row => ({ ...row })),
      };
      operation(draft);
      overlay = draft;
    },
  };
}
type AuthorizationState = ReturnType<typeof createP2AuthorizationState>;
type Writers = Pick<AuthorizationManagementCapability, "createCustomRole" | "renameCustomRole" |
  "replaceRoleGrants" | "deleteCustomRole" | "assignUserRole" | "setUserOverride">;

function roleChoice({ id, slug, displayName, isSystem }: AuthorizationRoleDetails) {
  return { id, slug, displayName, isSystem };
}

/**
 * Read projections and explicitly configured writers share one raw RBAC state.
 * Standalone readers have no mutation actor; request-bound capabilities also
 * check the controller's current authenticated session before each mutation.
 */
export function createP2AuthorizationReadCapability(
  baseline: PreviewRawBaseline,
  transientUsers: () => readonly P2AuthorizationIdentity[] = () => [],
  state: AuthorizationState = createP2AuthorizationState(baseline),
  currentRequestActor?: () => string | null,
  restricted?: (id: string, family: UserMeasureAdminRestrictionId) => boolean,
  history?: (id: string, change: AuthorizationHistoryChange) => void,
  availability: "available" | "unavailable" = "available",
): AuthorizationManagementCapability {
  function assertReadAvailable(): void {
    // A fixture outage must enter the original typed unavailable path, not
    // replace a permission decision or alter the underlying roles and grants.
    if (availability === "unavailable") throw new AuthorizationUnavailableError();
  }

  function readUsers(): P2AuthorizationIdentity[] {
    const users = [...baseline.users.map(({ identity }) => identity), ...transientUsers()]
      .map(({ id, name, email }) => ({ id, name, email }));
    if (new Set(users.map(user => user.id)).size !== users.length) {
      throw new Error("P2 duplicate authorization user identity");
    }
    return users;
  }

  function readRoleEntries(facts: AuthorizationFacts) {
    return [...facts.roles].sort((a, b) => Number(b.isSystem) - Number(a.isSystem) || a.slug.localeCompare(b.slug));
  }

  function requireRole(facts: AuthorizationFacts, roleId: string): AuthorizationRoleDetails {
    const role = facts.roles.find(item => item.id === roleId);
    if (!role) throw new AuthorizationNotFoundError("role does not exist");
    return role;
  }

  function requireUser(userId: string, users = readUsers()): void {
    if (!users.some(user => user.id === userId)) {
      throw new AuthorizationNotFoundError("user does not exist");
    }
  }

  function resolveUser(userId: string, users = readUsers(), facts = state.read()): UserAuthorization {
    requireUser(userId, users);
    const assignment = facts.assignments.find(item => item.userId === userId);
    const role = requireRole(facts, assignment?.roleId ?? builtInRoles.user.id);
    const grants = [...role.grants].sort();
    const overrides: UserAuthorization["overrides"] = {};
    const effective = new Set<PermissionKey>(grants);
    for (const override of facts.overrides.filter(item => item.userId === userId)
      .sort((a, b) => a.permission.localeCompare(b.permission))) {
      if (override.effect === "inherit") continue;
      overrides[override.permission] = override.effect;
      if (override.effect === "deny") effective.delete(override.permission);
      else if (override.effect === "allow") effective.add(override.permission);
      else throw new Error("P2 invalid permission override effect");
    }
    const bound = isBoundOwner(userId, baseline.ownerUserId);
    return {
      role: roleChoice(role),
      explicitAssignment: assignment !== undefined,
      grants,
      overrides,
      effectivePermissions: ownerAwareEffectivePermissions(userId, baseline.ownerUserId, effective),
      ...(bound ? { authoritySource: "owner" as const } : {}),
    };
  }

  function allowed(userId: string, permission: PermissionKey): boolean {
    const family = USER_MEASURE_ADMIN_RESTRICTIONS.find(key =>
      (USER_MEASURE_ADMIN_PERMISSION_FAMILIES[key] as readonly PermissionKey[]).includes(permission));
    return family === undefined || !restricted?.(userId, family);
  }

  const read: Pick<AuthorizationManagementCapability, "forUser" | "readManagementState" | "readUserManagementState"> = {
    async readManagementState(): Promise<AuthorizationManagementState> {
      assertReadAvailable();
      const users = readUsers();
      const facts = state.read();
      const roles = readRoleEntries(facts).map(role => ({ ...roleChoice(role), grants: [...role.grants].sort() }));
      return {
        roles,
        users: users.sort((a, b) => a.name.localeCompare(b.name) || a.email.localeCompare(b.email) || a.id.localeCompare(b.id))
          .map(user => {
            const authorization = resolveUser(user.id, users, facts);
            return { ...user, role: { ...authorization.role },
              explicitAssignment: authorization.explicitAssignment, authorization };
          }),
      };
    },
    async readUserManagementState(userId: string): Promise<AuthorizationUserManagementState> {
      requiredText(userId, "user id");
      assertReadAvailable();
      const facts = state.read();
      const authorization = resolveUser(userId, readUsers(), facts);
      const entries = readRoleEntries(facts);
      return {
        userId,
        roles: entries.map(roleChoice),
        elevatedRoleIds: entries.filter(role => role.grants.includes(BLOCK_MANAGE_PRIVILEGED_PERMISSION))
          .map(role => role.id),
        authorization,
      };
    },
    forUser(userId: string): PermissionResolver {
      requiredText(userId, "user id");
      // resolve() is consistent per handle; has() checks fresh facts.
      let cached: Promise<UserAuthorization> | undefined;
      return {
        resolve() {
          cached ??= Promise.resolve().then(() => {
            assertReadAvailable();
            const raw = resolveUser(userId);
            return { ...raw, effectivePermissions: raw.effectivePermissions.filter(permission => allowed(userId, permission)) };
          });
          return cached;
        },
        async has(permission: PermissionKey) {
          if (!isPermissionKey(permission)) {
            throw new InvalidAuthorizationInputError("permission must be a known catalog key");
          }
          assertReadAvailable();
          const users = readUsers();
          if (!users.some(user => user.id === userId)) return false;
          return resolveUser(userId, users).effectivePermissions.includes(permission) && allowed(userId, permission);
        },
      };
    },
  };

  // Each write validates input first, then checks trusted request identity,
  // active account, fresh permissions and exact Owner policy before changing
  // even a no-op. Owner is exempt from AP-10 administrative restrictions.
  function mutate(actorId: string, operation: (draft: AuthorizationFacts) => void): void {
    requiredText(actorId, "actor id");
    if (currentRequestActor?.() !== actorId) {
      throw new AuthorizationForbiddenError("actor is not the authenticated preview user");
    }
    const account = baseline.users.find(user => user.identity.id === actorId);
    if (!account && !readUsers().some(user => user.id === actorId)) throw new AccountMissingError();
    if (account && account.state.status !== "active") throw new AccountInactiveError();
    if (!canMutateAuthorization(actorId, baseline.ownerUserId)) {
      throw new AuthorizationForbiddenError("only the bound owner may mutate authorization");
    }
    const before = state.read();
    state.change(draft => {
      if (!resolveUser(actorId, readUsers(), draft).effectivePermissions.includes("access.authorization.manage")) {
        throw new AuthorizationForbiddenError("actor cannot manage authorization");
      }
      operation(draft);
    });
    if (!history) return;
    const after = state.read();
    for (const role of after.roles) {
      const prior = before.roles.find(item => item.id === role.id);
      const target = { targetType: "role" as const, targetId: role.id, targetLabel: role.displayName };
      if (!prior) history(actorId, { ...target, action: "role.created", context: { slug: role.slug } });
      else {
        if (prior.displayName !== role.displayName)
          history(actorId, { ...target, action: "role.renamed", context: { slug: role.slug, before: prior.displayName, after: role.displayName } });
        const added = role.grants.filter(key => !prior.grants.includes(key));
        const removed = prior.grants.filter(key => !role.grants.includes(key));
        if (added.length || removed.length)
          history(actorId, { ...target, action: "role.grantsChanged", context: { slug: role.slug, added, removed } });
      }
    }
    for (const role of before.roles.filter(role => !after.roles.some(item => item.id === role.id)))
      history(actorId, { action: "role.deleted", targetType: "role", targetId: role.id, targetLabel: role.displayName, context: { slug: role.slug } });
    const historyRole = (role: AuthorizationRoleDetails) => ({ id: role.id, slug: role.slug, name: role.displayName });
    for (const user of readUsers()) {
      const target = { targetType: "user" as const, targetId: user.id, targetLabel: user.name };
      const priorId = before.assignments.find(item => item.userId === user.id)?.roleId;
      const nextId = after.assignments.find(item => item.userId === user.id)?.roleId;
      if (nextId && priorId !== nextId)
        history(actorId, { ...target, action: "user.roleAssigned", context: {
          before: priorId ? historyRole(requireRole(before, priorId)) : null, after: historyRole(requireRole(after, nextId)),
        } });
      const prior = before.overrides.filter(item => item.userId === user.id), next = after.overrides.filter(item => item.userId === user.id);
      const keys = new Set([...prior, ...next].map(item => item.permission));
      for (const permission of keys) {
        const oldEffect = prior.find(item => item.permission === permission)?.effect;
        const newEffect = next.find(item => item.permission === permission)?.effect;
        const oldValue = oldEffect === "allow" || oldEffect === "deny" ? oldEffect : null;
        const newValue = newEffect === "allow" || newEffect === "deny" ? newEffect : null;
        if (oldValue !== newValue)
          history(actorId, { ...target, action: "user.overrideChanged", context: { permission, before: oldValue, after: newValue } });
      }
    }
  }

  const repository: AuthorizationCommandRepository = {
    async createCustomRole(actorId, { id, slug, displayName }) {
      mutate(actorId, draft => {
        if (draft.roles.some(role => role.slug === slug)) throw new AuthorizationRoleSlugConflictError("role slug already exists");
        draft.roles.push({ id, slug, displayName, isSystem: false, grants: [] });
      });
    },
    async renameCustomRole(actorId, roleId, input) {
      const { displayName } = input;
      mutate(actorId, draft => {
        const role = requireRole(draft, roleId);
        if (role.isSystem) throw new AuthorizationNotFoundError("custom role does not exist");
        role.displayName = displayName;
      });
    },
    async replaceRoleGrants(actorId, roleId, permissions) {
      const grants = [...permissions];
      mutate(actorId, draft => { requireRole(draft, roleId).grants = grants; });
    },
    async deleteCustomRole(actorId, roleId) {
      mutate(actorId, draft => {
        const role = requireRole(draft, roleId);
        if (role.isSystem) throw new AuthorizationNotFoundError("custom role does not exist");
        if (draft.assignments.some(row => row.roleId === roleId)) {
          throw new AuthorizationRoleAssignedError("role is assigned to users");
        }
        draft.roles = draft.roles.filter(row => row.id !== roleId);
      });
    },
    async assignUserRole(actorId, userId, roleId) {
      mutate(actorId, draft => {
        requireRole(draft, roleId);
        requireUser(userId);
        draft.assignments = draft.assignments.filter(row => row.userId !== userId);
        draft.assignments.push({ userId, roleId });
      });
    },
    async setUserOverride(actorId, userId, permission, effect) {
      mutate(actorId, draft => {
        requireUser(userId);
        draft.overrides = draft.overrides.filter(row => row.userId !== userId || row.permission !== permission);
        if (effect !== null) draft.overrides.push({ userId, permission, effect });
      });
    },
  };

  // All six commands use the production validators before the storage outcome.
  const service = new AuthorizationCommandService(repository);
  const writers: Writers = {
    async createCustomRole(...args) { return service.createCustomRole(...args); },
    async renameCustomRole(...args) { return service.renameCustomRole(...args); },
    async replaceRoleGrants(...args) { return service.replaceRoleGrants(...args); },
    async deleteCustomRole(...args) { return service.deleteCustomRole(...args); },
    async assignUserRole(...args) { return service.assignUserRole(...args); },
    async setUserOverride(...args) { return service.setUserOverride(...args); },
  };

  // The original application policy makes every writer Owner-only, including
  // elevated grant addition/removal, role switches and elevated custom deletion.
  // Only these six explicit writers are configured in the session flow.
  const configured = currentRequestActor ? { ...read, ...writers } : read;
  return new Proxy(configured as AuthorizationManagementCapability, {
    get(target, property, receiver) {
      // Promise resolution probes "then" even on ordinary non-thenable objects.
      if (property === "then") return undefined;
      if (typeof property === "symbol" || Object.hasOwn(target, property)) {
        return Reflect.get(target, property, receiver);
      }
      throw new P2AuthorizationManagementNotConfiguredError(property);
    },
  });
}
