import { AsyncLocalStorage } from "node:async_hooks";
import { APIError, getOAuthState } from "better-auth/api";
import type { Client } from "pg";

export const linkSessionStateKey = "vicoLinkSessionId";
// Only callback and direct identity-token link dispatch acquire this scope.
// Ordinary internal writes and non-OAuth credentials retain their own gates.
type Binding = { owner: string; id: string };
const callback = new AsyncLocalStorage<{ token: string | null; direct?: Binding }>();
export function withCallbackSession<T>(token: string | null, work: () => Promise<T>): Promise<T> {
  return callback.run({ token }, work);
}

export function withDirectLinkSession<T>(direct: Binding, token: string | null, work: () => Promise<T>): Promise<T> {
  return callback.run({ token, direct }, work);
}

export async function checkOAuthAccountWrite(connection: Pick<Client, "query">, owner: string): Promise<void> {
  const scope = callback.getStore();
  if (!scope) return;
  let target: unknown = scope.direct?.owner;
  let bound: unknown = scope.direct?.id;
  if (!scope.direct) {
    const state = await getOAuthState();
    if (state && !state.link) return; // ordinary provider sign-in rather than linking
    target = state?.link?.userId;
    bound = state?.serverContext?.[linkSessionStateKey];
  }
  if (target === owner && typeof bound === "string" && scope.token) {
    // Called with the owner row already locked and inside the account mutation
    // transaction. Concurrent session removal and account mutation serialize.
    const retained = await connection.query(
      `select id from "session" where id=$1 and user_id=$2 and token=$3 and expires_at>timezone('UTC',clock_timestamp()) for share`,
      [bound, owner, scope.token],
    );
    if (retained.rowCount === 1) return;
  }
  throw new APIError("UNAUTHORIZED", { message: "Account linking requires the original session" });
}
