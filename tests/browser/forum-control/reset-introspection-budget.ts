import { Client } from "pg";
import { databaseName } from "./config";

// The pinned OAuth provider uses shared per-path buckets without a trusted IP.
// Token isolation is opt-in at the independent final-session scenario boundary.
const buckets = ["no-trusted-ip|/oauth2/introspect"];

async function resetOAuthBudget() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--include-token") buckets.push("no-trusted-ip|/oauth2/token");
  else if (args.length !== 0) throw new Error();
  const url = new URL(process.env.DATABASE_URL ?? "invalid:");
  if (!["127.0.0.1", "localhost"].includes(url.hostname) || url.pathname !== "/" + databaseName) throw new Error();
  const client = new Client({ connectionString: url.href, connectionTimeoutMillis: 3000, query_timeout: 3000 });
  try {
    await client.connect();
    const identity = (await client.query("select current_database() db,current_schema() schema")).rows[0];
    if (identity?.db !== databaseName || identity?.schema !== "public") throw new Error();
    await client.query("delete from public.rate_limit where key=any($1::text[])", [buckets]);
  } finally {
    await client.end();
  }
}

try {
  await resetOAuthBudget();
} catch {
  console.error("Disposable fixture OAuth budget reset failed");
  process.exitCode = 1;
}
