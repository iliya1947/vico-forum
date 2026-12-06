import type { Client } from "pg";
import { AuthLifecycleTransaction } from "../app/auth/lifecycle-transaction.server";

/** Internal ceiling for this draft, not a price/rate/plan guarantee. */
export const forumControlGitHubSubrequestHardMaximum = 1_000;
type Connection = Pick<Client, "query">;
interface GitHubSubrequestBudgetOptions {
  readonly dailyLimit?: number;
  /** Fresh dedicated idle client; close/discard always and never replay work. */
  readonly withDedicatedConnection: <T>(work: (client: Connection) => Promise<T>) => Promise<T>;
}

const reserveSql = `
  insert into forum_control_github_subrequest_budget as budget (window_day, used)
  values ((statement_timestamp() at time zone 'UTC')::date, 1)
  on conflict (window_day) do update set used = budget.used + 1
    where budget.used < least($1::integer, 1000)
  returning used
`;

/**
 * Supply only as the native App transport's reserveSubrequest dependency.
 * One global UTC counter, distinct from ingress. Each authorized outbound
 * attempt spends one unit, including mint, preflight and verification.
 * The wrapper never performs, retries, or refunds an outbound request.
 */
export function createForumControlGitHubSubrequestBudget({
  dailyLimit = 0, withDedicatedConnection,
}: GitHubSubrequestBudgetOptions): () => Promise<boolean> {
  if (!Number.isSafeInteger(dailyLimit) || dailyLimit < 0 || dailyLimit > forumControlGitHubSubrequestHardMaximum ||
      typeof withDedicatedConnection !== "function") {
    throw new TypeError("Invalid forum control GitHub subrequest budget");
  }
  return async () => {
    if (dailyLimit === 0) return false;
    try {
      const reserved = await withDedicatedConnection(async connection => {
        const lifecycle = new AuthLifecycleTransaction(connection);
        return lifecycle.run(async () => {
          const reply = await connection.query<{ used: number }>(reserveSql, [dailyLimit]);
          if (reply.command !== "INSERT") throw new Error("Unexpected subrequest budget acknowledgement");
          if (reply.rowCount === 0 && reply.rows.length === 0) return false;
          const used = reply.rows[0]?.used;
          if (reply.rowCount !== 1 || reply.rows.length !== 1 ||
              typeof used !== "number" || !Number.isSafeInteger(used) || used < 1 || used > dailyLimit) {
            throw new Error("Unexpected subrequest reservation");
          }
          return true;
        });
      });
      // A lost or malformed acknowledgement is not authorization. The host
      // disposes the connection, does not retry here and must never refund.
      return reserved === true;
    } catch {
      return false;
    }
  };
}
