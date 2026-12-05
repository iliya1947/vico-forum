import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

// The vector extension lives in public and is shared by isolated test schemas.
// Reset/migrate public once before starting any parallel test file.
export default async function setup() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required for disposable database tests");
  const url = new URL(databaseUrl);
  if (!["postgres:", "postgresql:"].includes(url.protocol) ||
    !["127.0.0.1", "localhost"].includes(url.hostname) ||
    !url.pathname.endsWith("_test") || url.search !== "") {
    throw new Error("Disposable loopback *_test PostgreSQL without connection options is required");
  }
  const client = new Client({ connectionString: databaseUrl, options: "-c search_path=public" });
  await client.connect();
  try {
    const { rows } = await client.query<{ safe: boolean }>(
      "select current_database() = $1 and current_setting('server_version_num')::int between 170000 and 179999 and current_setting('server_encoding') = 'UTF8' as safe",
      [decodeURIComponent(url.pathname.slice(1))],
    );
    if (rows[0]?.safe !== true) throw new Error("Expected the disposable PostgreSQL 17 loopback database");
    await client.query("drop schema if exists drizzle cascade; drop schema public cascade; create schema public");
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  } finally {
    await client.end();
  }
}
