import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import pg from "pg";
import {
  assertMigrationHistoryForPhase,
  parseProductionMigrationPhase,
  readExpectedMigrationHistory,
} from "./production-migration-contract.mjs";
import {
  applicationTables as baselineApplicationTables,
  assertProductionPrivilegeContract,
  readProductionPrivilegeSnapshot,
} from "./production-privileges.mjs";
import {
  assertProductionSchemaManifest,
  loadProductionSchemaManifest,
  readProductionSchemaSnapshot,
} from "./production-schema-manifest.mjs";

const databaseUrl = globalThis.process.env.DATABASE_URL;
assert.ok(databaseUrl, "DATABASE_URL is required");
const runtimeRole = globalThis.process.env.RUNTIME_DATABASE_ROLE;
assert.ok(runtimeRole, "RUNTIME_DATABASE_ROLE is required");
const phase = parseProductionMigrationPhase(globalThis.process.env.PRODUCTION_MIGRATION_PHASE);
const migrationMembershipsValue = globalThis.process.env.MIGRATION_DATABASE_ROLE_MEMBERSHIPS;
assert.notEqual(
  migrationMembershipsValue,
  undefined,
  "MIGRATION_DATABASE_ROLE_MEMBERSHIPS is required (use an empty value for no memberships)",
);
const migrationMemberships = migrationMembershipsValue
  .split(",")
  .map((role) => role.trim())
  .filter(Boolean);
assert.equal(
  new Set(migrationMemberships).size,
  migrationMemberships.length,
  "MIGRATION_DATABASE_ROLE_MEMBERSHIPS must not contain duplicates",
);
const journal = JSON.parse(await readFile("drizzle/meta/_journal.json", "utf8"));
const expectedMigrationHistory = await readExpectedMigrationHistory(journal);

const requiredBaselineTables = new Map([
  [
    "locales",
    new Map([
      ["tag", "text"],
      ["translation_status", "text"],
      ["publication_status", "text"],
      ["direction", "text"],
      ["fallback_chain", "_text"],
      ["aliases", "_text"],
      ["match_tags", "_text"],
      ["native_name", "text"],
      ["presentation_metadata", "jsonb"],
      ["created_at", "timestamptz"],
      ["updated_at", "timestamptz"],
    ]),
  ],
  [
    "ui_translations",
    new Map([
      ["locale", "text"],
      ["namespace", "text"],
      ["key", "text"],
      ["origin", "text"],
      ["status", "text"],
      ["source_fingerprint", "text"],
      ["translated_payload", "jsonb"],
      ["generation_policy_version", "text"],
      ["provider", "text"],
      ["provider_model", "text"],
      ["provenance_metadata", "jsonb"],
      ["created_at", "timestamptz"],
      ["updated_at", "timestamptz"],
    ]),
  ],
  [
    "ui_translation_bundles",
    new Map([
      ["locale", "text"],
      ["namespace", "text"],
      ["bundle_version", "text"],
      ["resources", "jsonb"],
      ["compiled_at", "timestamptz"],
    ]),
  ],
  ["user", new Map([
    ["id", "text"], ["name", "text"], ["email", "text"], ["email_verified", "bool"],
    ["image", "text"], ["created_at", "timestamp"], ["updated_at", "timestamp"], ["locale", "text"],
  ])],
  ["session", new Map([
    ["id", "text"], ["expires_at", "timestamp"], ["token", "text"], ["created_at", "timestamp"],
    ["updated_at", "timestamp"], ["ip_address", "text"], ["user_agent", "text"], ["user_id", "text"],
  ])],
  ["account", new Map([
    ["id", "text"], ["account_id", "text"], ["provider_id", "text"], ["user_id", "text"],
    ["access_token", "text"], ["refresh_token", "text"], ["id_token", "text"],
    ["access_token_expires_at", "timestamp"], ["refresh_token_expires_at", "timestamp"],
    ["scope", "text"], ["password", "text"], ["created_at", "timestamp"], ["updated_at", "timestamp"],
  ])],
  ["verification", new Map([
    ["id", "text"], ["identifier", "text"], ["value", "text"], ["expires_at", "timestamp"],
    ["created_at", "timestamp"], ["updated_at", "timestamp"],
  ])],
  ["rate_limit", new Map([
    ["id", "text"], ["key", "text"], ["count", "int4"], ["last_request", "int8"],
  ])],
]);

const accountStateMigrationTag = "0065_sa04_account_state_foundation";
// Only the authenticated inclusion of this migration changes the known column
// set. These columns are all nullable, including when the table is populated.
const accountStateColumns = new Map([
  ["deactivated_at", "timestamptz"],
  ["deactivated_by_user_id", "text"],
  ["retain_at_least_until", "timestamptz"],
]);

const nullableBaselineColumns = new Set([
  "user.image",
  "user.locale",
  "session.ip_address",
  "session.user_agent",
  "account.access_token",
  "account.refresh_token",
  "account.id_token",
  "account.access_token_expires_at",
  "account.refresh_token_expires_at",
  "account.scope",
  "account.password",
  "ui_translations.generation_policy_version",
  "ui_translations.provider",
  "ui_translations.provider_model",
]);

const client = new pg.Client({ connectionString: databaseUrl });

try {
  await client.connect();

  const server = await client.query(`
    SELECT
      current_setting('server_version_num')::integer AS version_num,
      current_setting('server_encoding') AS server_encoding
  `);
  assert.equal(server.rows.length, 1, "Expected one PostgreSQL settings row");
  assert.ok(
    server.rows[0].version_num >= 170000 && server.rows[0].version_num < 180000,
    `Expected PostgreSQL 17, received server_version_num=${server.rows[0].version_num}`,
  );
  assert.equal(server.rows[0].server_encoding, "UTF8", "Expected UTF-8 server encoding");

  const migrationHistory = await client.query(`
    SELECT created_at::text AS created_at, hash
    FROM drizzle.__drizzle_migrations
    ORDER BY created_at
  `);
  assertMigrationHistoryForPhase({
    phase,
    journal,
    expectedHistory: expectedMigrationHistory,
    actualHistory: migrationHistory.rows.map(({ created_at, hash }) => ({
      createdAt: created_at,
      hash,
    })),
  });

  let targetManifest;
  if (phase === "pre") {
    const accountStateIndex = journal.entries.findIndex(({ tag }) => tag === accountStateMigrationTag);
    assert.notEqual(accountStateIndex, -1, `Checked-in journal must contain ${accountStateMigrationTag}`);
    await verifyKnownAppliedBaseline(client, migrationHistory.rows.length > accountStateIndex);
  } else {
    targetManifest = await loadProductionSchemaManifest();
    assert.equal(
      targetManifest.targetMigration,
      journal.entries.at(-1)?.tag,
      "Production schema manifest must target the newest checked-in migration",
    );
    assertProductionSchemaManifest(
      await readProductionSchemaSnapshot(client),
      targetManifest,
    );
  }

  const reservedLocaleRows = await client.query(`
    SELECT tag
    FROM public.locales
    WHERE lower(tag) = ANY (ARRAY['en', 'api', 'assets']::text[])
    ORDER BY tag
  `);
  assert.deepEqual(
    reservedLocaleRows.rows,
    [],
    "Persistent locale registry must not contain bootstrap/reserved locale rows",
  );

  const persistentEnglishRows = await client.query(`
    SELECT 'translation' AS source, locale FROM public.ui_translations WHERE lower(btrim(locale, chr(32) || chr(9) || chr(10) || chr(13) || chr(12) || chr(11))) = 'en'
    UNION ALL
    SELECT 'bundle' AS source, locale FROM public.ui_translation_bundles WHERE lower(btrim(locale, chr(32) || chr(9) || chr(10) || chr(13) || chr(12) || chr(11))) = 'en'
  `);
  assert.deepEqual(
    persistentEnglishRows.rows,
    [],
    "Canonical English UI resources must remain code-owned rather than persistent rows",
  );

  const identity = await client.query("SELECT current_user AS migration_role");
  const migrationRole = identity.rows[0].migration_role;
  const expectedApplicationTables = phase === "post"
    ? Object.keys(targetManifest.tables).sort()
    : baselineApplicationTables;
  const privilegeSnapshot = await readProductionPrivilegeSnapshot(client, {
    migrationRole,
    runtimeRole,
    applicationTables: expectedApplicationTables,
  });
  assertProductionPrivilegeContract(privilegeSnapshot, {
    migrationRole,
    runtimeRole,
    migrationMemberships,
    applicationTables: expectedApplicationTables,
  });

  globalThis.console.log(
    `Production database ${phase}-migration schema and privilege verification passed.`,
  );
} finally {
  await client.end();
}

async function verifyKnownAppliedBaseline(database, accountStateApplied) {
  for (const [tableName, baselineColumns] of requiredBaselineTables) {
    const addedColumns = tableName === "user" && accountStateApplied ? accountStateColumns : undefined;
    const requiredColumns = addedColumns ? new Map([...baselineColumns, ...addedColumns]) : baselineColumns;
    const tableColumns = await database.query(
      `SELECT column_name, udt_name, is_nullable
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1`,
      [tableName],
    );
    const columnsByName = new Map(tableColumns.rows.map((row) => [row.column_name, row]));
    assert.equal(
      columnsByName.size,
      requiredColumns.size,
      `Unexpected column set for public.${tableName}`,
    );
    for (const [columnName, udtName] of requiredColumns) {
      const column = columnsByName.get(columnName);
      assert.ok(column, `Expected public.${tableName}.${columnName} to exist`);
      assert.equal(column.udt_name, udtName, `Unexpected type for public.${tableName}.${columnName}`);
      const expectedNullable = addedColumns?.has(columnName) || nullableBaselineColumns.has(`${tableName}.${columnName}`)
        ? "YES" : "NO";
      assert.equal(
        column.is_nullable,
        expectedNullable,
        `Unexpected nullability for public.${tableName}.${columnName}`,
      );
    }
  }
}
