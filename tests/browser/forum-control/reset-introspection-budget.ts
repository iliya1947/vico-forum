import { Client } from "pg";
import { databaseName } from "./config";

// Better Auth 1.7.7 keys database counters as normalized IP (or the
// no-trusted-IP sentinel), a pipe, and the exact normalized endpoint.
// Built Worker HTTP requests and in-process requests can use different IPs.
// Select only persisted keys with the exact allowed path, never guess the IP.
const introspectPath = "/oauth2/introspect";
const tokenPath = "/oauth2/token";
const endpointOfKey = "substring(key from '^[^|]+[|](/[^|]+)$')";

async function resetOAuthBudget() {
  const args = process.argv.slice(2);
  const includeToken = args.length === 1 && args[0] === "--include-token";
  const verifyToken = args.length === 1 && args[0] === "--verify-token";
  if (args.length !== 0 && !includeToken && !verifyToken) throw new Error();
  const paths = includeToken ? [introspectPath, tokenPath] : [introspectPath];
  const url = new URL(process.env.DATABASE_URL ?? "invalid:");
  if (!["127.0.0.1", "localhost"].includes(url.hostname) || url.pathname !== "/" + databaseName) throw new Error();
  const client = new Client({ connectionString: url.href, connectionTimeoutMillis: 3000, query_timeout: 3000 });
  try {
    await client.connect();
    const identity = (await client.query("select current_database() db,current_schema() schema")).rows[0];
    if (identity?.db !== databaseName || identity?.schema !== "public") throw new Error();
    if (verifyToken) {
      // The final mint performs exactly one token request. Verify the real
      // persisted limiter was exercised after the reset, without logging keys.
      const result = await client.query<{ count: number }>(
        "select count from public.rate_limit where " + endpointOfKey + "=$1", [tokenPath]);
      if (result.rowCount !== 1 || result.rows[0].count !== 1) throw new Error();
      console.log("FORUM_CONTROL_DIAG final-token-budget-native-count-1");
      return;
    }
    const removed = await client.query<{ endpoint: string }>(
      "delete from public.rate_limit where " + endpointOfKey + "=any($1::text[]) returning " + endpointOfKey + " as endpoint", [paths]);
    if (includeToken) {
      const remaining = await client.query("select 1 from public.rate_limit where " + endpointOfKey + "=$1", [tokenPath]);
      if (remaining.rowCount !== 0) throw new Error();
      console.log("FORUM_CONTROL_DIAG final-token-budget-cleared-" +
        removed.rows.filter(row => row.endpoint === tokenPath).length);
    }
  } finally {
    await client.end();
  }
}

try {
  await resetOAuthBudget();
} catch {
  console.error("Disposable fixture OAuth budget operation failed");
  process.exitCode = 1;
}
