import { spawnSync } from "node:child_process";
import { Client } from "pg";
import { assertFirstLaunchDbTarget } from "./first-launch/first-launch-db-target.mjs";

const APPROVED_TARGET = "a455e541393ebb7155d7b6a55e730eda23eb34f3f56b48eedf432d1bbc1e38a6";
const RUNTIME = "vico_forum_runtime";
const WEB = "vico_forum_web";

function run(command, args, extraEnv = {}) {
  const r = spawnSync(command, args, {
    env: { ...process.env, ...extraEnv }, stdio: "ignore", timeout: 10 * 60 * 1000,
  });
  if (r.error || r.status !== 0) throw new Error("bootstrap subprocess failed");
}

async function blankPreflight(client) {
  const { rows: [row] } = await client.query(`
    SELECT current_database() = 'vico_forum'
       AND current_user = 'vico_forum_migrator'
       AND session_user = current_user
       AND current_setting('server_version_num')::integer BETWEEN 170000 AND 179999
       AND current_setting('server_encoding') = 'UTF8'
       AND has_database_privilege(current_user, current_database(), 'CREATE')
       AND has_schema_privilege(current_user, 'public', 'CREATE')
       AND NOT EXISTS (
         SELECT FROM pg_namespace WHERE nspname = 'drizzle'
       )
       AND NOT EXISTS (
         SELECT FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public'
       )
       AND NOT EXISTS (
         SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public'
       )
       AND NOT EXISTS (
         SELECT FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public'
       )
       AND (
         SELECT count(*) = 3
         FROM pg_roles
         WHERE rolname IN ('vico_forum_migrator', 'vico_forum_runtime', 'vico_forum_web')
           AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
           AND NOT EXISTS (SELECT FROM pg_auth_members WHERE member = pg_roles.oid)
           AND has_database_privilege(rolname, current_database(), 'CONNECT')
           AND (rolname = 'vico_forum_migrator' OR (
             NOT has_database_privilege(rolname, current_database(), 'CREATE')
             AND has_schema_privilege(rolname, 'public', 'USAGE')
             AND NOT has_schema_privilege(rolname, 'public', 'CREATE')
           ))
       ) AS ok
  `);
  if (!row?.ok) throw new Error("blank target contract failed");
}

export async function bootstrap() {
  let client;
  let stage = "context";
  try {
    const { GITHUB_REF, GITHUB_SHA, GITHUB_RUN_ATTEMPT, EXPECTED_SHA, DATABASE_URL,
      RUNTIME_DATABASE_ROLE, WEB_RUNTIME_DATABASE_ROLE, MIGRATION_DATABASE_ROLE_MEMBERSHIPS } = process.env;
    if (GITHUB_REF !== "refs/heads/main" || GITHUB_RUN_ATTEMPT !== "1" ||
        !/^[a-f0-9]{40}$/.test(EXPECTED_SHA ?? "") || GITHUB_SHA !== EXPECTED_SHA ||
        RUNTIME_DATABASE_ROLE !== RUNTIME || WEB_RUNTIME_DATABASE_ROLE !== WEB ||
        MIGRATION_DATABASE_ROLE_MEMBERSHIPS !== "") throw new Error("invalid launch context");
    stage = "direct-target";
    assertFirstLaunchDbTarget(DATABASE_URL, APPROVED_TARGET);
    stage = "metadata";
    run("pnpm", ["db:check"]);
    stage = "blank-preflight";
    client = new Client({ connectionString: DATABASE_URL, connectionTimeoutMillis: 10000 });
    client.on("error", () => {});
    await client.connect();
    const { rows: [lock] } = await client.query("SELECT pg_try_advisory_lock(872119, 27652) AS ok");
    if (!lock?.ok) throw new Error("bootstrap already running");
    await blankPreflight(client);
    stage = "migrate";
    run("pnpm", ["db:migrate"]);
    stage = "registry-grants";
    await client.query("BEGIN");
    try {
      await client.query(
        "GRANT SELECT ON TABLE public.locales, public.ui_translations, public.ui_translation_bundles TO vico_forum_runtime"
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    }
    stage = "postflight";
    run(process.execPath, [".github/scripts/verify-production-migration.mjs"], {
      PRODUCTION_MIGRATION_PHASE: "post",
    });
    console.log("CLEAN_NEON_BOOTSTRAP stage=postflight result=passed");
  } catch {
    console.error(`CLEAN_NEON_BOOTSTRAP stage=${stage} result=failed`);
    process.exitCode = 1;
  } finally {
    await client?.end().catch(() => {});
  }
}

await bootstrap();
