import {
  admitForumControlAuthorizationCode, admitForumControlConsent, isForumControlAuthorizationCode, forumControlOAuthError,
  type ForumControlOAuthInvocation,
} from "../forum-control/oauth-provider.server";
import { admitForumControlTokenInsert, revokeForumControlProviderSelection } from "../forum-control/delegation-store.server";
import { ForumControlDenied } from "../forum-control/delegation-admission.server";
import { AccountMethodConflictError, assertRemainingAccountMethod } from "./account-security-lifecycle.server";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { APIError, type BetterAuthOptions } from "better-auth";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Client, QueryResultRow } from "pg";
import { AuthLifecycleTransaction } from "./lifecycle-transaction.server";
import { isPostgresConnectionTimeout, isPostgresQueryTimeout } from "../../db/postgres-deadlines";
import { isPostgresAvailabilityFailure } from "../localization/persistent-registry";
import {
  AccountInactiveError, AccountMissingError, AccountStateUnexpectedError,
  AccountStateUnavailableError, assertActiveAccountForMutation,
} from "../../db/account-state";

/** Distinguishes an I4a late session-write denial from unrelated auth failures. */
export class InactiveSessionWriteError extends APIError {
  constructor() {
    super("UNAUTHORIZED", { message: "Unauthorized" }, { "Cache-Control": "private, no-store" });
  }
}

function classifySessionWriteSqlError(error: unknown): AccountStateUnavailableError | AccountStateUnexpectedError {
  const seen = new Set<unknown>();
  let current = error;
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    if (isPostgresAvailabilityFailure(current) || isPostgresConnectionTimeout(current) ||
      isPostgresQueryTimeout(current)) {
      return new AccountStateUnavailableError({ cause: error });
    }
    current = (current as { cause?: unknown }).cause;
  }
  return new AccountStateUnexpectedError({ cause: error });
}

/**
 * Better Auth 1.7.7's actual adapter writes are the atomic persistence seam.
 * Session create/update (I4a), existing-user update/updateMany (I4b)
 * account create/update/updateMany/delete/deleteMany (I4c), and session
 * delete/deleteMany (I4d) use the native request connection for persisted
 * target resolution, active user-row lock, original adapter write and COMMIT.
 * New-user creation and physical user deletion remain on their original paths.
 */
export function guardBetterAuthSessionWrites(
  database: NodePgDatabase & { $client: Client },
  factory: ReturnType<typeof drizzleAdapter>,
  onAccountStateError?: (error: unknown) => void,
  consumeOwnSignOutToken?: (token: string) => boolean,
  lifecycle = new AuthLifecycleTransaction(database.$client),
  forumControl?: ForumControlOAuthInvocation,
): ReturnType<typeof drizzleAdapter> {
  const connection = database.$client;
  lifecycle.assertConnection(connection);
  return (options: BetterAuthOptions) => {
    const adapter = factory(options);
    // The transaction callback receives the same guarded adapter and native
    // connection. All independent adapter calls are ordered by the owner.
    const wrap = (current: typeof adapter): typeof adapter => new Proxy(current, {
      get(target, property, receiver) {
        const method = Reflect.get(target, property, receiver);
        if (property === "transaction" && typeof method === "function") {
          return <T>(fn: (trx: typeof adapter) => Promise<T>): Promise<T> =>
            lifecycle.runAdapterOperation(() => fn(wrap(current)), true);
        }
        if (typeof method !== "function") return method;
        return (...args: unknown[]) => {
          const command = args[0] as {
            model?: unknown;
            data?: { userId?: unknown };
            where?: { field?: unknown; value?: unknown; operator?: unknown }[];
            update?: { userId?: unknown; id?: unknown };
          } | undefined;
          if (forumControl && command) {
            const config = forumControl.config;
            const model = command.model;
            const tokenModel = model === "oauthAccessToken" || model === "oauthRefreshToken";
            const verificationCreate = model === "verification" && property === "create" && isForumControlAuthorizationCode(command.data);
            const consentWrite = model === "oauthConsent" && (property === "create" || property === "update");
            const tokenCreate = tokenModel && property === "create";
            const tokenRevoke = tokenModel &&
              (property === "delete" || property === "deleteMany" ||
                (property === "incrementOne" && forumControl.operation === "revoke"));
            // The authorization-code endpoint can ask to clean up a family
            // without giving this adapter proof that authorizes revocation.
            // Fail closed on that side effect, not on native code consumption
            // or credential-backed refresh and explicit revocation. A no-op
            // lets the provider return its normal grant error without rolling
            // back unrelated protections in the native request transaction.
            if (tokenRevoke && forumControl.operation === "code") {
              const family = command.where?.length === 1 ? command.where[0] : undefined;
              if (property === "deleteMany" && family?.field === "authorizationCodeId" &&
                (family.operator === undefined || family.operator === "eq") &&
                typeof family.value === "string" && family.value.length > 0) {
                return Promise.resolve(0);
              }
              return Promise.reject(forumControlOAuthError());
            }
            if (verificationCreate || consentWrite || tokenCreate || tokenRevoke) {
              return lifecycle.runAdapterOperation(async () => {
                try {
                  if (verificationCreate) {
                    await admitForumControlAuthorizationCode(connection, config, command.data);
                  } else if (consentWrite) {
                    let data: unknown = command.data;
                    if (property === "update") {
                      const id = command.where?.length === 1 && command.where[0].field === "id"
                        ? command.where[0].value : null;
                      if (typeof id !== "string") throw new ForumControlDenied();
                      const existing: unknown = await Reflect.apply(Reflect.get(target, "findOne"), target,
                        [{ model, where: command.where }]);
                      if (!existing || typeof existing !== "object") throw new ForumControlDenied();
                      data = { ...existing, ...command.update };
                    }
                    await admitForumControlConsent(connection, config, data);
                  } else if (tokenCreate) {
                    if (forumControl.operation !== "code" && forumControl.operation !== "refresh") {
                      throw new ForumControlDenied();
                    }
                    forumControl.mintAttempted = true;
                    await admitForumControlTokenInsert(connection, lifecycle, config, command.data,
                      forumControl.operation === "code");
                  } else if (tokenRevoke) {
                    // The native provider selects these rows after token/client
                    // validation or during its replay invalidation. Resolve
                    // the grant before the native delete removes the evidence.
                    if (forumControl.operation !== "refresh" && forumControl.operation !== "revoke") {
                      throw new ForumControlDenied();
                    }
                    if (!command.where?.length) throw new ForumControlDenied();
                    if (model !== "oauthAccessToken" && model !== "oauthRefreshToken") throw new ForumControlDenied();
                    await revokeForumControlProviderSelection(connection, config, model, command.where);
                  }
                  return await Reflect.apply(method, target, args);
                } catch (error) {
                  if (error instanceof ForumControlDenied) throw forumControlOAuthError();
                  throw error;
                }
              }, true);
            }
          }
          const sessionWrite = command?.model === "session" &&
            (property === "create" || property === "update");
          const userWrite = command?.model === "user" &&
            (property === "update" || property === "updateMany");
          const accountWrite = command?.model === "account" &&
            (property === "create" || property === "update" || property === "updateMany" ||
              property === "delete" || property === "deleteMany");
          const sessionDelete = command?.model === "session" &&
            (property === "delete" || property === "deleteMany");
          if (!sessionWrite && !userWrite && !accountWrite && !sessionDelete) {
            return lifecycle.runAdapterOperation(async () => Reflect.apply(method, target, args));
          }

          // Only wrapper-owned SQL is classified here. Adapter/BA errors
          // retain their original semantics and are not reclassified.
          const query = async <T extends QueryResultRow>(sql: string, params?: unknown[]) => {
            try { return await connection.query<T>(sql, params); }
            catch (error) { throw classifySessionWriteSqlError(error); }
          };
          return lifecycle.runAdapterOperation(async () => {
            try {
              if (accountWrite) {
                if (property === "create") {
                  // BA createAccount/linkAccount and both registration paths
                  // resolve the owner before canonical adapter persistence.
                  await assertActiveAccountForMutation(connection, command.data?.userId as string);
                } else {
                  // BA updateAccount/deleteAccount select by the persisted account
                  // primary key. updatePassword targets one owner's credential rows;
                  // deleteAccounts targets all account rows of one persisted owner.
                  const where = command.where;
                  if (!where?.length) throw new AccountStateUnexpectedError();
                  const fields = new Map<string, string>();
                  for (const selector of where) {
                    if ((selector.field !== "id" && selector.field !== "userId" &&
                      selector.field !== "providerId" && selector.field !== "accountId") ||
                      typeof selector.value !== "string" || !selector.value ||
                      (selector.operator !== undefined && selector.operator !== "eq") ||
                      fields.has(selector.field)) {
                      throw new AccountStateUnexpectedError();
                    }
                    fields.set(selector.field, selector.value);
                  }
                  const idOnly = fields.size === 1 && fields.has("id");
                  const ownerOnly = fields.size === 1 && fields.has("userId") &&
                    property === "deleteMany";
                  const credentialSet = fields.size === 3 && fields.has("userId") &&
                    fields.get("providerId") === "credential" &&
                    fields.get("accountId") === fields.get("userId") &&
                    property === "updateMany";
                  if (!idOnly && !ownerOnly && !credentialSet) {
                    throw new AccountStateUnexpectedError();
                  }
                  const selected = idOnly
                    ? await query<{ user_id: string }>(
                      'select user_id from "account" where id = $1',
                      [fields.get("id")],
                    )
                    : credentialSet
                      ? await query<{ user_id: string }>(
                        'select user_id from "account" where user_id = $1 and provider_id = $2 and account_id = $3',
                        [fields.get("userId"), fields.get("providerId"), fields.get("accountId")],
                      )
                      : await query<{ user_id: string }>(
                        'select user_id from "account" where user_id = $1',
                        [fields.get("userId")],
                      );
                  const owners = new Set(selected.rows.map(row => row.user_id));
                  if (idOnly && selected.rows.length > 1 || owners.size > 1) {
                    throw new AccountStateUnexpectedError();
                  }
                  if (!owners.size) {
                    return property === "updateMany" || property === "deleteMany" ? 0 : null;
                  }
                  const owner = owners.values().next().value;
                  if (typeof owner !== "string" || !owner ||
                    (command.update?.userId !== undefined && command.update.userId !== owner) ||
                    (command.update?.id !== undefined && command.update.id !== fields.get("id"))) {
                    throw new AccountStateUnexpectedError();
                  }
                  await assertActiveAccountForMutation(connection, owner);
                  if (property === "delete" || property === "deleteMany") {
                    const deleted = idOnly
                      ? await query<{ id: string }>('select id from account where id=$1 and user_id=$2', [fields.get("id"), owner])
                      : await query<{ id: string }>('select id from account where user_id=$1', [owner]);
                    const configured = options.socialProviders?.google;
                    const google = typeof configured === "function" ? await configured() : configured;
                    await assertRemainingAccountMethod(connection, owner, deleted.rows.map(row => row.id),
                      !!google && !!google.clientId && !!google.clientSecret);
                  }
                }
              } else if (userWrite) {
                // BA 1.7.7 internalAdapter.updateUser uses a unique id selector;
                // updateUserByEmail uses a normalized, unique email selector.
                // Resolve and lock the persisted row, never the submitted update.
                const where = command.where;
                const selector = where?.length === 1 ? where[0] : null;
                if (!selector || (selector.field !== "id" && selector.field !== "email") ||
                  typeof selector.value !== "string" || !selector.value ||
                  (selector.operator !== undefined && selector.operator !== "eq")) {
                  throw new AccountStateUnexpectedError();
                }
                const rows = (await query<{ id: string }>(
                  selector.field === "id"
                    ? 'select id from "user" where id = $1 for no key update'
                    : 'select id from "user" where email = $1 for no key update',
                  [selector.value],
                )).rows;
                if (rows.length > 1) throw new AccountStateUnexpectedError();
                if (!rows.length) {
                  return property === "updateMany" ? 0 : null;
                }
                // An update can modify the target's attributes, not transfer its id.
                if (command.update?.id !== undefined && command.update.id !== rows[0].id) {
                  throw new AccountStateUnexpectedError();
                }
                await assertActiveAccountForMutation(connection, rows[0].id);
              } else if (property === "create") {
                await assertActiveAccountForMutation(connection, command.data?.userId as string);
              } else if (sessionDelete) {
                // BA 1.7.7 deletes one session by token, all owned sessions by
                // userId, or a selected token list. Resolve the actual persisted
                // owner; never trust an arbitrary request actor or submitted owner.
                const where = command.where;
                const selector = where?.length === 1 ? where[0] : null;
                const token = selector?.field === "token" && typeof selector.value === "string"
                  ? selector.value : null;
                const byToken = property === "delete" && token && token.length > 0 &&
                  (selector?.operator === undefined || selector.operator === "eq");
                const byUser = property === "deleteMany" && selector?.field === "userId" &&
                  typeof selector.value === "string" && selector.value.length > 0 &&
                  (selector.operator === undefined || selector.operator === "eq");
                const byTokens = property === "deleteMany" && selector?.field === "token" &&
                  selector.operator === "in" && Array.isArray(selector.value) &&
                  selector.value.every(value => typeof value === "string" && value.length > 0);
                if (!byToken && !byUser && !byTokens) throw new AccountStateUnexpectedError();
                const rows = byToken
                  ? (await query<{ user_id: string }>(
                    'select distinct user_id from "session" where token = $1', [token],
                  )).rows
                  : byUser
                    ? (await query<{ user_id: string }>(
                      'select distinct user_id from "session" where user_id = $1', [selector!.value],
                    )).rows
                    : (await query<{ user_id: string }>(
                      'select distinct user_id from "session" where token = any($1::text[])',
                      [selector!.value],
                    )).rows;
                if (rows.length > 1) throw new AccountStateUnexpectedError();
                if (!rows.length) {
                  return property === "deleteMany" ? 0 : null;
                }
                const owner = rows[0].user_id;
                // Only the signed current cookie of /sign-out admits inactive
                // cleanup. Never extend that exception to revoke or bulk writes.
                const ownSignOut = !!byToken && !!token && consumeOwnSignOutToken?.(token) === true;
                try {
                  await assertActiveAccountForMutation(connection, owner);

                } catch (error) {
                  if (!(error instanceof AccountInactiveError) || !ownSignOut) throw error;
                  // The same FOR NO KEY UPDATE row lock survives this caught
                  // inactive result through the canonical DELETE and COMMIT.
                }
              } else {
                // The pinned internalAdapter.updateSession writes by the trusted
                // session token, not a caller-supplied userId or request identity.
                const where = command.where;
                const selector = where?.length === 1 ? where[0] : null;
                if (selector?.field !== "token" || typeof selector.value !== "string" ||
                  (selector.operator !== undefined && selector.operator !== "eq")) {
                  throw new AccountStateUnexpectedError();
                }
                const rows = (await query<{ user_id: string }>(
                  'select user_id from "session" where token = $1', [selector.value],
                )).rows;
                if (rows.length > 1) throw new AccountStateUnexpectedError();
                if (rows.length === 0) {
                  return null;
                }
                // A session-target transfer must not bypass its original owner.
                if (command.update?.userId !== undefined &&
                  command.update.userId !== rows[0].user_id) {
                  throw new AccountStateUnexpectedError();
                }
                await assertActiveAccountForMutation(connection, rows[0].user_id);
              }

              return await Reflect.apply(method, target, args);
            } catch (failure) {
              if (failure instanceof AccountMethodConflictError) {
                throw new APIError("CONFLICT", { message: "A usable sign-in method is required" },
                  { "Cache-Control": "private, no-store" });
              }
              // Classify inside the owned callback so rollback-only preserves
              // the same public error even if the nested caller catches it.
              if (failure instanceof AccountInactiveError || failure instanceof AccountMissingError) {
                if (userWrite || accountWrite) {
                  throw new APIError("UNAUTHORIZED", { message: "Unauthorized" }, { "Cache-Control": "private, no-store" });
                }
                throw new InactiveSessionWriteError();
              }
              if (failure instanceof AccountStateUnavailableError ||
                failure instanceof AccountStateUnexpectedError) {
                onAccountStateError?.(failure);
              }
              throw failure;
            }
          }, true);
        };
      },
    });
    return wrap(adapter);
  };
}
