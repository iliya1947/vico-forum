import type { Client } from "pg";

export const defaultControlRequestLimit = 10000;
export function controlBudgetLimit(value: number, maximum: number): number {
  if (!Number.isSafeInteger(value) || value < 0 || value > maximum) throw new Error("Invalid forum control budget");
  return value;
}
/** Global UTC account window, shared across sessions, grants and clients.
 * Ambiguous acknowledgements are charged, never refunded or retried here. */
export async function debitControlBudget(db: Pick<Client, "query">, kind: "request" | "recovery", limit: number): Promise<boolean> {
  controlBudgetLimit(limit, kind === "request" ? 10000 : 10);
  if (limit === 0) return false;
  const column = kind === "request" ? "requests" : "recoveries";
  const result = await db.query(`insert into forum_control_budget(window_start,requests,recoveries)
    values(date_trunc('day',clock_timestamp() at time zone 'UTC') at time zone 'UTC',${kind === "request" ? "1,0" : "0,1"})
    on conflict(window_start) do update set ${column}=forum_control_budget.${column}+1
    where forum_control_budget.${column}<$1 returning window_start`, [limit]);
  return result.rowCount === 1;
}
