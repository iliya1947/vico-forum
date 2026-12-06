import type { Client } from "pg";
import { AuthLifecycleTransaction } from "../app/auth/lifecycle-transaction.server";

export const forumControlIngressHardMaximum = 10_000;
type BudgetConnection = Pick<Client, "query">;
/** Must open a dedicated fresh idle client, never an ambient transaction.
 * The host must close/discard it on every outcome and must not replay work. */
interface ForumControlIngressBudgetOptions {
  readonly dailyLimit?: number;
  readonly withDedicatedConnection: <T>(work: (connection: BudgetConnection) => Promise<T>) => Promise<T>;
}
export type ForumControlIngressDecision = "allow" | "budget-refused" | "budget-unavailable";

// One row for all routed request/status/webhook calls, regardless of user,
// client, grants, routes or Workers. UTC is derived from the database's
// statement instant; conflict resolution atomically serializes the counter.
const reserveSql = `
  insert into forum_control_ingress_budget as budget (window_day, used)
  values ((statement_timestamp() at time zone 'UTC')::date, 1)
  on conflict (window_day) do update set used = budget.used + 1
    where budget.used < least($1::integer, 10000)
  returning used
`;

export function createForumControlIngressBudget({
  dailyLimit = 0, withDedicatedConnection,
}: ForumControlIngressBudgetOptions): () => Promise<ForumControlIngressDecision> {
  if (!Number.isSafeInteger(dailyLimit) || dailyLimit < 0 || dailyLimit > forumControlIngressHardMaximum ||
      typeof withDedicatedConnection !== "function") {
    throw new TypeError("Invalid forum control ingress budget");
  }
  return async () => {
    if (dailyLimit === 0) return "budget-refused";
    try {
      const reserved = await withDedicatedConnection(async connection => {
        const lifecycle = new AuthLifecycleTransaction(connection);
        return lifecycle.run(async () => {
          const result = await connection.query<{ used: number }>(reserveSql, [dailyLimit]);
          if (result.command !== "INSERT") throw new Error("Unexpected budget acknowledgement");
          if (result.rowCount === 0 && result.rows.length === 0) return false;
          const used = result.rows[0]?.used;
          if (result.rowCount !== 1 || result.rows.length !== 1 ||
              typeof used !== "number" || !Number.isSafeInteger(used) || used < 1 || used > dailyLimit) {
            throw new Error("Unexpected budget reservation");
          }
          return true;
        });
      });
      // Never allow downstream work before a proven native COMMIT. An
      // uncertain debit is not reversed, retried or refunded by this gate.
      return reserved === true ? "allow" : reserved === false ? "budget-refused" : "budget-unavailable";
    } catch {
      return "budget-unavailable";
    }
  };
}

export function guardForumControlIngress<Args extends unknown[]>(
  reserve: () => Promise<ForumControlIngressDecision>,
  handle: (...args: Args) => Response | Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args) => {
    let decision: ForumControlIngressDecision;
    try { decision = await reserve(); }
    catch { decision = "budget-unavailable"; }
    if (decision === "allow") return handle(...args);
    return new Response(null, {
      status: decision === "budget-refused" ? 429 : 503,
      headers: { "cache-control": "private, no-store", "referrer-policy": "no-referrer" },
    });
  };
}
