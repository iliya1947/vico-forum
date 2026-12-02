import type { CommandTransaction } from "./command-transaction";
import type { Pool, PoolClient, QueryResultRow } from "pg";
import { AUTHORIZATION_MANAGE_PERMISSION, isPermissionKey, type PermissionKey } from "../app/authorization/catalog";
import { canMutateAuthorization, isBoundOwner, ownerAwareEffectivePermissions, validOwnerUserId } from "../app/authorization/owner";
import { BLOCK_MANAGE_PRIVILEGED_PERMISSION } from "./user-measure-authority";
import { assertNoActiveUserMeasureRestrictionPg } from "./user-measure-policy";
import { assertActiveAccountForMutation } from "./account-state";

import { appendAuthorizationHistory, historyLabel, type AuthorizationHistoryChange, type HistoryRole } from "./admin-history";

export type OverrideEffect = "allow" | "deny";
export interface AuthorizationRole { id: string; slug: string; displayName: string; isSystem: boolean }
export interface UserAuthorization {
  role: AuthorizationRole;
  explicitAssignment: boolean;
  grants: PermissionKey[];
  overrides: Partial<Record<PermissionKey, OverrideEffect>>;
  effectivePermissions: PermissionKey[];
  /** Trusted effective-authority source, not a persisted role or grant. */
  authoritySource?: "owner";
}
export interface AuthorizationUserSummary { id: string; name: string; email: string; role: AuthorizationRole; explicitAssignment: boolean }
export interface AuthorizationRoleDetails extends AuthorizationRole { grants: PermissionKey[] }
export interface AuthorizationRoleCursor { isSystem: boolean; slug: string }
export interface AuthorizationUserDetails extends AuthorizationUserSummary { authorization: UserAuthorization }
export interface AuthorizationManagementState { roles: AuthorizationRoleDetails[]; users: AuthorizationUserDetails[] }
export interface AuthorizationUserManagementState {
  userId: string; roles: AuthorizationRole[]; authorization: UserAuthorization;
  elevatedRoleIds?: string[];
}

export class AuthorizationForbiddenError extends Error {}
export class AuthorizationNotFoundError extends Error {}
export class AuthorizationRoleAssignedError extends Error {}
export class AuthorizationRoleSlugConflictError extends Error {}

type Queryable = Pick<Pool | PoolClient, "query">;

export class PostgresAuthorizationRepository {
  constructor(
    private readonly pool: Pool | null,
    private readonly ownerUserId?: string,
    private readonly measureAdmission: typeof assertNoActiveUserMeasureRestrictionPg =
      assertNoActiveUserMeasureRestrictionPg,
    private readonly transaction?: CommandTransaction,
  ) {}

  /** Guard the elevated key inside the existing serialized authorization transaction. */
  private requireBoundOwner(actorId: string): void {
    if (!isBoundOwner(actorId, this.ownerUserId)) {
      throw new AuthorizationForbiddenError("only the bound owner may change elevated block-management authority");
    }
  }

  async listRoles(): Promise<AuthorizationRole[]> {
    return this.readRoles(this.transaction?.client ?? this.pool!);
  }

  /** Stable bounded role/grant projection; no user or override catalog reads. */
  async listRoleDetailsPage(after?: AuthorizationRoleCursor): Promise<{ roles: AuthorizationRoleDetails[]; next: AuthorizationRoleCursor | null }> {
    return this.withReadSnapshot(async database => {
      const size = 25;
      const selected = (await database.query<RoleRow>(
        `select id, slug, display_name, is_system from authz_roles
          where $1::boolean is null or ($1 and not is_system)
            or (is_system=$1 and slug collate "C" > $2::text collate "C")
          order by is_system desc, slug collate "C" limit $3`,
        [after?.isSystem ?? null, after?.slug ?? null, size + 1])).rows;
      const roles = selected.slice(0, size).map(mapRole);
      const grants = roles.length ? (await database.query<{ role_id: string; permission_key: PermissionKey }>(
        "select role_id, permission_key from authz_role_permissions where role_id=any($1::text[]) order by role_id, permission_key",
        [roles.map(role => role.id)])).rows : [];
      const grantsByRole = new Map<string, PermissionKey[]>();
      for (const grant of grants) {
        const list = grantsByRole.get(grant.role_id) ?? [];
        list.push(grant.permission_key);
        grantsByRole.set(grant.role_id, list);
      }
      const last = roles.at(-1);
      return { roles: roles.map(role => ({ ...role, grants: grantsByRole.get(role.id) ?? [] })),
        next: selected.length > size && last ? { isSystem: last.isSystem, slug: last.slug } : null };
    });
  }

  async listUsers(): Promise<AuthorizationUserSummary[]> {
    return this.readUsers(this.transaction?.client ?? this.pool!);
  }

  async readManagementState(): Promise<AuthorizationManagementState> {
    return this.withReadSnapshot(async (database) => {
      const roles = await this.readRoles(database);
      const users = await this.readUsers(database);
      const grants = await database.query<{ role_id: string; permission_key: PermissionKey }>(
        "select role_id, permission_key from authz_role_permissions order by role_id, permission_key",
      );
      const overrides = await database.query<{ user_id: string; permission_key: PermissionKey; effect: OverrideEffect }>(
        "select user_id, permission_key, effect from authz_user_permission_overrides order by user_id, permission_key",
      );

    const grantsByRole = new Map<string, PermissionKey[]>();
    for (const row of grants.rows) {
      const roleGrants = grantsByRole.get(row.role_id) ?? [];
      roleGrants.push(row.permission_key);
      grantsByRole.set(row.role_id, roleGrants);
    }
    const overridesByUser = new Map<string, Array<{ permission: PermissionKey; effect: OverrideEffect }>>();
    for (const row of overrides.rows) {
      const userOverrides = overridesByUser.get(row.user_id) ?? [];
      userOverrides.push({ permission: row.permission_key, effect: row.effect });
      overridesByUser.set(row.user_id, userOverrides);
    }

      return {
        roles: roles.map((role) => ({ ...role, grants: [...(grantsByRole.get(role.id) ?? [])] })),
        users: users.map((user) => {
          const roleGrants = [...(grantsByRole.get(user.role.id) ?? [])];
          const userOverrides = overridesByUser.get(user.id) ?? [];
          const overrideMap: Partial<Record<PermissionKey, OverrideEffect>> = {};
          const effectivePermissions = new Set<PermissionKey>(roleGrants);
          for (const override of userOverrides) {
            overrideMap[override.permission] = override.effect;
            if (override.effect === "allow") effectivePermissions.add(override.permission);
            else effectivePermissions.delete(override.permission);
          }
          return {
            ...user,
            authorization: {
              role: user.role,
              explicitAssignment: user.explicitAssignment,
              grants: roleGrants,
              overrides: overrideMap,
              effectivePermissions: ownerAwareEffectivePermissions(user.id, this.ownerUserId, effectivePermissions),
              ...(isBoundOwner(user.id, this.ownerUserId) ? { authoritySource: "owner" as const } : {}),
            },
          };
        }),
      };
    });
  }

  /** One target and role choices in a single consistent read-only snapshot; no other users or role grants. */
  async readUserManagementState(userId: string): Promise<AuthorizationUserManagementState> {
    return this.withReadSnapshot(async (database) => ({
      userId,
      roles: await this.readRoles(database),
      elevatedRoleIds: (await database.query<{ role_id: string }>(
        "select role_id from authz_role_permissions where permission_key=$1",
        [BLOCK_MANAGE_PRIVILEGED_PERMISSION],
      )).rows.map(row=>row.role_id),
      authorization: await this.resolveUserFrom(userId, database),
    }));
  }

  async readRole(roleId: string): Promise<(AuthorizationRole & { grants: PermissionKey[] }) | undefined> {
    const role = await (this.transaction?.client ?? this.pool!).query<RoleRow>(
      "select id, slug, display_name, is_system from authz_roles where id = $1", [roleId],
    );
    if (!role.rows[0]) return undefined;
    return { ...mapRole(role.rows[0]), grants: await this.readRoleGrants(roleId) };
  }

  async readRoleGrants(roleId: string, database: Queryable = this.transaction?.client ?? this.pool!): Promise<PermissionKey[]> {
    const result = await database.query<{ permission_key: PermissionKey }>(
      "select permission_key from authz_role_permissions where role_id = $1 order by permission_key", [roleId],
    );
    return result.rows.map((row) => row.permission_key);
  }

  async resolveUser(userId: string, database?: Queryable): Promise<UserAuthorization> {
    if (database) return this.resolveUserFrom(userId, database);
    return this.withReadSnapshot((snapshot) => this.resolveUserFrom(userId, snapshot));
  }

  private async resolveUserFrom(userId: string, database: Queryable): Promise<UserAuthorization> {
    const role = await database.query<RoleRow & { explicit_assignment: boolean }>(`
      select r.id, r.slug, r.display_name, r.is_system, (ur.user_id is not null) explicit_assignment
      from "user" u
      left join authz_user_roles ur on ur.user_id = u.id
      join authz_roles r on r.id = coalesce(ur.role_id, (select id from authz_roles where slug = 'user'))
      where u.id = $1`, [userId]);
    const selected = role.rows[0];
    if (!selected) {
      const existingUser = await database.query("select 1 from \"user\" where id = $1", [userId]);
      if (!existingUser.rowCount) throw new AuthorizationNotFoundError("user does not exist");
      throw new AuthorizationNotFoundError("built-in user role is missing");
    }
    const [grants, overrideRows] = await Promise.all([
      this.readRoleGrants(selected.id, database),
      database.query<{ permission_key: PermissionKey; effect: OverrideEffect }>(
        "select permission_key, effect from authz_user_permission_overrides where user_id = $1 order by permission_key", [userId],
      ),
    ]);
    const overrides: Partial<Record<PermissionKey, OverrideEffect>> = {};
    for (const row of overrideRows.rows) overrides[row.permission_key] = row.effect;
    const keys = new Set<PermissionKey>(grants);
    for (const row of overrideRows.rows) {
      if (row.effect === "allow") keys.add(row.permission_key);
      else keys.delete(row.permission_key);
    }
    return {
      role: mapRole(selected), explicitAssignment: selected.explicit_assignment,
      grants, overrides, effectivePermissions: ownerAwareEffectivePermissions(userId, this.ownerUserId, keys),
      ...(isBoundOwner(userId, this.ownerUserId) ? { authoritySource: "owner" as const } : {}),
    };
  }

  async hasPermission(userId: string, permission: PermissionKey): Promise<boolean> {
    return effectivePermission(this.transaction?.client ?? this.pool!, userId, permission, this.ownerUserId);
  }

  createCustomRole(actorId: string, role: { id: string; slug: string; displayName: string }) {
    return this.mutate(actorId, async (client) => {
      try {
        await client.query(
          "insert into authz_roles (id, slug, display_name, is_system) values ($1, $2, $3, false)",
          [role.id, role.slug, role.displayName],
        );
      } catch (error) {
        if (isDatabaseConstraint(error, "23505", "authz_roles_slug_unique")) {
          throw new AuthorizationRoleSlugConflictError("role slug already exists");
        }
        throw error;
      }
      return { action: "role.created", targetType: "role", targetId: role.id, targetLabel: historyLabel(role.displayName), context: { slug: role.slug } };
    });
  }

  renameCustomRole(actorId: string, roleId: string, input: { displayName: string }) {
    return this.mutate(actorId, async (client) => {
      const before = await this.historyRole(client, roleId);
      const result = await client.query(
        "update authz_roles set display_name = $2, updated_at = now() where id = $1 and not is_system",
        [roleId, input.displayName],
      );
      if (result.rowCount === 0) throw new AuthorizationNotFoundError("custom role does not exist");
      if (before.rawName === input.displayName) return;
      return { action: "role.renamed", targetType: "role", targetId: roleId, targetLabel: historyLabel(input.displayName),
        context: { slug: before.slug, before: before.name, after: historyLabel(input.displayName) } };
    });
  }

  replaceRoleGrants(actorId: string, roleId: string, permissions: readonly PermissionKey[]) {
    return this.mutate(actorId, async (client) => {
      const role = await this.historyRole(client, roleId);
      const before = await this.readRoleGrants(roleId, client);
      const added = [...new Set(permissions)].filter(key => !before.includes(key)).sort();
      const removed = before.filter(key => !permissions.includes(key));
      if (!added.length && !removed.length) return;
      if (added.includes(BLOCK_MANAGE_PRIVILEGED_PERMISSION) || removed.includes(BLOCK_MANAGE_PRIVILEGED_PERMISSION)) {
        this.requireBoundOwner(actorId);
      }
      await client.query("delete from authz_role_permissions where role_id = $1", [roleId]);
      for (const permission of permissions) {
        await client.query("insert into authz_role_permissions (role_id, permission_key) values ($1, $2)", [roleId, permission]);
      }
      return { action: "role.grantsChanged", targetType: "role", targetId: roleId, targetLabel: role.name,
        context: { slug: role.slug, added, removed } };
    });
  }

  deleteCustomRole(actorId: string, roleId: string) {
    return this.mutate(actorId, async (client) => {
      const role = await this.historyRole(client, roleId);
      // Deleting an unassigned elevated custom role cascades its grants: this is
      // a privileged revoke and must pass the same fresh Owner gate.
      const elevated = await client.query<{ protected_change: boolean }>(`
        select exists (
          select 1 from authz_role_permissions p
          join authz_roles r on r.id = p.role_id
          where p.role_id = $1 and p.permission_key = $2 and not r.is_system
        ) protected_change`, [roleId, BLOCK_MANAGE_PRIVILEGED_PERMISSION]);
      if (elevated.rows[0]?.protected_change) this.requireBoundOwner(actorId);
      try {
        const result = await client.query("delete from authz_roles where id = $1 and not is_system", [roleId]);
        if (result.rowCount === 0) throw new AuthorizationNotFoundError("custom role does not exist");
      } catch (error) {
        if (isDatabaseCode(error, "23503")) throw new AuthorizationRoleAssignedError("role is assigned to users");
        throw error;
      }
      return { action: "role.deleted", targetType: "role", targetId: roleId, targetLabel: role.name, context: { slug: role.slug } };
    });
  }

  assignUserRole(actorId: string, userId: string, roleId: string) {
    return this.mutate(actorId, async (client) => {
      const role = await this.historyRole(client, roleId);
      const user = await this.historyUser(client, userId);
      const previous = await client.query<{role_id: string}>("select role_id from authz_user_roles where user_id = $1", [userId]);
      if (previous.rows[0]?.role_id === roleId) return;
      // Neither granting nor stripping elevated authority through a role switch may bypass the owner gate.
      // The previous role includes the implicit built-in user role when no assignment exists.
      const elevatedRoleSwitch = await client.query<{ protected_change: boolean }>(`
        select exists (
          select 1 from authz_role_permissions
          where permission_key = $3
            and role_id in (
              $1, coalesce($2, (select id from authz_roles where slug = 'user'))
            )
        ) protected_change`,
        [roleId, previous.rows[0]?.role_id ?? null, BLOCK_MANAGE_PRIVILEGED_PERMISSION],
      );
      if (elevatedRoleSwitch.rows[0]?.protected_change) this.requireBoundOwner(actorId);
      const old = previous.rows[0] ? await this.historyRole(client, previous.rows[0].role_id) : null;
      await client.query(`insert into authz_user_roles (user_id, role_id) values ($1, $2)
        on conflict (user_id) do update set role_id = excluded.role_id, assigned_at = now()`, [userId, roleId]);
      return { action: "user.roleAssigned", targetType: "user", targetId: userId, targetLabel: user,
        context: { before: old ? this.roleContext(old) : null, after: this.roleContext(role) } };
    });
  }

  setUserOverride(actorId: string, userId: string, permission: PermissionKey, effect: OverrideEffect | null) {
    return this.mutate(actorId, async (client) => {
      const user = await this.historyUser(client, userId);
      const previous = await client.query<{effect: OverrideEffect}>("select effect from authz_user_permission_overrides where user_id = $1 and permission_key = $2", [userId, permission]);
      const before = previous.rows[0]?.effect ?? null;
      if (before === effect) return;
      if (permission === BLOCK_MANAGE_PRIVILEGED_PERMISSION) this.requireBoundOwner(actorId);
      if (effect === null) {
        await client.query("delete from authz_user_permission_overrides where user_id = $1 and permission_key = $2", [userId, permission]);
      } else {
        await client.query(`insert into authz_user_permission_overrides (user_id, permission_key, effect) values ($1, $2, $3)
          on conflict (user_id, permission_key) do update set effect = excluded.effect, updated_at = now()`,
        [userId, permission, effect]);
      }
      return { action: "user.overrideChanged", targetType: "user", targetId: userId, targetLabel: user,
        context: { permission, before, after: effect } };
    });
  }

  private roleContext(role: HistoryRole): HistoryRole { return { id: role.id, slug: role.slug, name: role.name }; }
  private async historyRole(client: Pick<PoolClient, "query">, id: string) {
    const result = await client.query<{id: string; slug: string; display_name: string}>("select id, slug, display_name from authz_roles where id = $1 for key share", [id]);
    const role = result.rows[0];
    if (!role) throw new AuthorizationNotFoundError("role does not exist");
    return { id: role.id, slug: role.slug, name: historyLabel(role.display_name), rawName: role.display_name };
  }
  private async historyUser(client: Pick<PoolClient, "query">, id: string) {
    const result = await client.query<{name: string}>('select name from "user" where id = $1 for key share', [id]);
    if (!result.rows[0]) throw new AuthorizationNotFoundError("user does not exist");
    return historyLabel(result.rows[0].name);
  }

  private async readRoles(database: Queryable): Promise<AuthorizationRole[]> {
    const result = await database.query<RoleRow>(
      "select id, slug, display_name, is_system from authz_roles order by is_system desc, slug",
    );
    return result.rows.map(mapRole);
  }

  private async readUsers(database: Queryable): Promise<AuthorizationUserSummary[]> {
    const result = await database.query<RoleRow & { user_id: string; user_name: string; email: string; explicit_assignment: boolean }>(`
      select u.id user_id, u.name user_name, u.email, r.id, r.slug, r.display_name, r.is_system,
        (ur.user_id is not null) explicit_assignment
      from "user" u left join authz_user_roles ur on ur.user_id = u.id
      join authz_roles r on r.id = coalesce(ur.role_id, (select id from authz_roles where slug = 'user'))
      order by u.name, u.email, u.id`);
    return result.rows.map((row) => ({ id: row.user_id, name: row.user_name, email: row.email,
      role: mapRole(row), explicitAssignment: row.explicit_assignment }));
  }

  private async withReadSnapshot<T>(operation: (client: Pick<PoolClient, "query">) => Promise<T>): Promise<T> {
    if (this.transaction) return operation(this.transaction.client);
    const client = await this.pool!.connect();
    let transactionStarted = false;
    try {
      await client.query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
      transactionStarted = true;
      const result = await operation(client);
      await client.query("COMMIT");
      transactionStarted = false;
      return result;
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query("ROLLBACK");
        } catch {
          // Preserve the original operation/COMMIT error.
        }
      }
      throw error;
    } finally {
      client.release();
    }
  }

  private async mutate(actorId: string, operation: (client: Pick<PoolClient, "query">) => Promise<AuthorizationHistoryChange | void>): Promise<void> {
    const apply = async (client: Pick<PoolClient, "query">) => {
      const lock = await client.query<{ id: number }>(
        "select id from authz_mutation_lock where id = 1 for update",
      );
      if (!lock.rows[0]) throw new AuthorizationNotFoundError("authorization mutation lock is missing");
      // The shared authz mutex must precede the actor row lock. This same
      // transaction retains both locks through the operation and History COMMIT.
      await assertActiveAccountForMutation(client, actorId);
      if (!(await effectivePermission(client, actorId, AUTHORIZATION_MANAGE_PERMISSION, this.ownerUserId))) {
        throw new AuthorizationForbiddenError("actor cannot manage authorization");
      }
      // This current-release application policy is independent of ordinary management grants.
      // Apply it before dispatching any operation, including unchanged/no-op requests.
      if (!canMutateAuthorization(actorId, this.ownerUserId)) {
        throw new AuthorizationForbiddenError("only the bound owner may mutate authorization");
      }
      // Administrative suppression is checked in the same serialized transaction.
      await this.measureAdmission(client, actorId, "admin.usersAccess", this.ownerUserId);
      await this.transaction?.admit();
      const change = await operation(client);
      if (change) await appendAuthorizationHistory(client, actorId, change);
    };
    if (this.transaction) return apply(this.transaction.client);
    const client = await this.pool!.connect();
    try {
      await client.query("begin");
      await apply(client);
      await client.query("commit");
    } catch (error) {
      try { await client.query("rollback"); } catch { /* preserve original failure */ }
      throw error;
    } finally { client.release(); }
  }

}

interface RoleRow extends QueryResultRow { id: string; slug: string; display_name: string; is_system: boolean }
function mapRole(row: RoleRow): AuthorizationRole {
  return { id: row.id, slug: row.slug, displayName: row.display_name, isSystem: row.is_system };
}

/** Raw current RBAC/Owner lookup; also usable on the caller-owned mutation transaction. */
export async function effectivePermission(
  database: Queryable, userId: string, permission: PermissionKey, ownerUserId?: string,
): Promise<boolean> {
  if (!isPermissionKey(permission)) return false;
  const result = await database.query<{ allowed: boolean }>(`select case
    when $3::text is not null and u.id = $3 then true
    when o.effect = 'deny' then false when o.effect = 'allow' then true
    when rp.permission_key is not null then true else false end allowed
    from "user" u
    left join authz_user_permission_overrides o on o.user_id = u.id and o.permission_key = $2
    left join authz_user_roles ur on ur.user_id = u.id
    join authz_roles r on r.id = coalesce(ur.role_id, (select id from authz_roles where slug = 'user'))
    left join authz_role_permissions rp on rp.role_id = r.id and rp.permission_key = $2
    where u.id = $1`, [userId, permission, validOwnerUserId(ownerUserId) ?? null]);
  return result.rows[0]?.allowed ?? false;
}

function isDatabaseCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

function isDatabaseConstraint(error: unknown, code: string, constraint: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code
    && "constraint" in error && error.constraint === constraint;
}
