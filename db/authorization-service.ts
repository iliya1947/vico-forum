import { isPermissionKey, PERMISSION_CATALOG, type PermissionKey } from "../app/authorization/catalog";
import { PostgresAuthorizationRepository, type OverrideEffect, type UserAuthorization } from "./authorization-repository";

export class InvalidAuthorizationInputError extends Error {}

export class AuthorizationUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super("authorization infrastructure unavailable", options);
    this.name = "AuthorizationUnavailableError";
  }
}

export interface PermissionResolver {
  has(permission: PermissionKey): Promise<boolean>;
  resolve(): Promise<UserAuthorization>;
}

export interface AuthorizationCapability {
  forUser(userId: string): PermissionResolver;
}
export interface AuthorizationManagementCapability extends AuthorizationCapability {
  listRoles(): ReturnType<AuthorizationService["listRoles"]>;
  readRole(roleId: string): ReturnType<AuthorizationService["readRole"]>;
  listUsers(): ReturnType<AuthorizationService["listUsers"]>;
  resolveUser(userId: string): ReturnType<AuthorizationService["resolveUser"]>;
  readManagementState(): ReturnType<AuthorizationService["readManagementState"]>;
  readUserManagementState(userId: string): ReturnType<AuthorizationService["readUserManagementState"]>;
  createCustomRole(actorId: string, input: { slug: string; displayName: string }): ReturnType<AuthorizationService["createCustomRole"]>;
  renameCustomRole(actorId: string, roleId: string, input: { displayName: string }): ReturnType<AuthorizationService["renameCustomRole"]>;
  replaceRoleGrants(actorId: string, roleId: string, permissions: unknown, snapshot: unknown): ReturnType<AuthorizationService["replaceRoleGrants"]>;
  deleteCustomRole(actorId: string, roleId: string): ReturnType<AuthorizationService["deleteCustomRole"]>;
  assignUserRole(actorId: string, userId: string, roleId: string): ReturnType<AuthorizationService["assignUserRole"]>;
  setUserOverride(actorId: string, userId: string, permission: unknown, effect: unknown): ReturnType<AuthorizationService["setUserOverride"]>;
}

export class AuthorizationService {
  constructor(private readonly repository: PostgresAuthorizationRepository) {}
  listRoles() { return this.repository.listRoles(); }
  listUsers() { return this.repository.listUsers(); }
  readManagementState() { return this.repository.readManagementState(); }
  readUserManagementState(userId: string) { return this.repository.readUserManagementState(text(userId, "user id")); }
  readRole(roleId: string) { return this.repository.readRole(text(roleId, "role id")); }
  resolveUser(userId: string) { return this.repository.resolveUser(text(userId, "user id")); }

  createCustomRole(actorId: string, input: { slug: string; displayName: string }) {
    return this.repository.createCustomRole(text(actorId, "actor id"), {
      id: crypto.randomUUID(), slug: slug(input.slug), displayName: text(input.displayName, "display name"),
    });
  }
  renameCustomRole(actorId: string, roleId: string, input: { displayName: string }) {
    return this.repository.renameCustomRole(text(actorId, "actor id"), text(roleId, "role id"), {
      displayName: text(input.displayName, "display name"),
    });
  }
  replaceRoleGrants(actorId: string, roleId: string, permissions: unknown, snapshot: unknown) {
    if (!Array.isArray(permissions) || !permissions.every(isPermissionKey)) invalid("permissions must be known catalog keys");
    const expected = expectedRoleGrants(snapshot);
    return this.repository.replaceRoleGrants(text(actorId, "actor id"), text(roleId, "role id"), [...new Set(permissions)], expected);
  }
  deleteCustomRole(actorId: string, roleId: string) {
    return this.repository.deleteCustomRole(text(actorId, "actor id"), text(roleId, "role id"));
  }
  assignUserRole(actorId: string, userId: string, roleId: string) {
    return this.repository.assignUserRole(text(actorId, "actor id"), text(userId, "user id"), text(roleId, "role id"));
  }
  setUserOverride(actorId: string, userId: string, permission: unknown, effect: unknown) {
    if (!isPermissionKey(permission)) invalid("permission must be a known catalog key");
    if (effect !== "allow" && effect !== "deny" && effect !== null) invalid("override must be allow, deny, or null");
    return this.repository.setUserOverride(text(actorId, "actor id"), text(userId, "user id"), permission, effect as OverrideEffect | null);
  }
}

export function createAuthorizationCapability(repository: PostgresAuthorizationRepository): AuthorizationCapability {
  return { forUser(userId) {
    const validUserId = text(userId, "user id");
    // A new operation gets a fresh handle even when the capability is reused.
    // Repeated resolve() calls on this handle share one consistent snapshot.
    let current: Promise<UserAuthorization> | undefined;
    const resolve = () => {
      if (!current) current = repository.resolveUser(validUserId);
      return current;
    };
    return {
      resolve,
      async has(permission) {
        if (!PERMISSION_CATALOG.includes(permission)) invalid("permission must be a known catalog key");
        return repository.hasPermission(validUserId, permission);
      },
    };
  } };
}

function expectedRoleGrants(snapshot: unknown): PermissionKey[] {
  if (typeof snapshot !== "string") invalid("role grants snapshot is required");
  let grants: unknown;
  try { grants = JSON.parse(snapshot); } catch { invalid("role grants snapshot must be valid JSON"); }
  if (!Array.isArray(grants) || grants.length > PERMISSION_CATALOG.length ||
      !grants.every(isPermissionKey) || new Set(grants).size !== grants.length) {
    invalid("role grants snapshot must contain unique catalog keys");
  }
  return grants;
}

function text(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") invalid(`${field} must not be blank`);
  return value as string;
}
function slug(value: unknown): string {
  const result = text(value, "role slug");
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(result)) invalid("role slug is invalid");
  return result;
}
function invalid(message: string): never { throw new InvalidAuthorizationInputError(message); }
