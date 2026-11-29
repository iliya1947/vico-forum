import { Client } from "pg";
import { databaseName } from "./config";

// The pinned OAuth provider uses a shared per-path bucket when the in-process
// introspection request has no trusted proxy IP.
const fixtureBucket = "no-trusted-ip|/oauth2/introspect";

async function resetIntrospectionBudget() {
  const url = new URL(process.env.DATABASE_URL ?? "invalid:");
  if (!["127.0.0.1", "localhost"].includes(url.hostname) || url.pathname !== "/" + databaseName) throw new Error();
  const client = new Client({ connectionString: url.href, connectionTimeoutMillis: 3000, query_timeout: 3000 });
  try {
    await client.connect();
    const identity = (await client.query("select current_database() db,current_schema() schema")).rows[0];
    if (identity?.db !== databaseName || identity?.schema !== "public") throw new Error();
    await client.query("delete from public.rate_limit where key=$1", [fixtureBucket]);
  } finally {
    await client.end();
  }
}

try {
  await resetIntrospectionBudget();
} catch {
  console.error("Disposable fixture introspection budget reset failed");
  process.exitCode = 1;
}
