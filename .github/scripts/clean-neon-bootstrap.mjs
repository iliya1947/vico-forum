import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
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
       AND NOT has_database_privilege(current_user, current_database(), 'CREATE WITH GRANT OPTION')
       AND NOT has_schema_privilege(current_user, 'public', 'CREATE WITH GRANT OPTION')
       AND EXISTS (
         SELECT FROM pg_database d CROSS JOIN LATERAL aclexplode(d.datacl) acl
         WHERE d.datname = current_database() AND acl.grantor = d.datdba
           AND acl.grantee = current_user::regrole AND acl.privilege_type = 'CREATE'
           AND NOT acl.is_grantable
       )
       AND EXISTS (
         SELECT FROM pg_namespace n CROSS JOIN LATERAL aclexplode(n.nspacl) acl
         WHERE n.nspname = 'public' AND acl.grantor = n.nspowner
           AND acl.grantee = current_user::regrole AND acl.privilege_type = 'CREATE'
           AND NOT acl.is_grantable
       )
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
           AND has_schema_privilege(rolname, 'public', 'USAGE')
           AND (
             SELECT count(*) = 1 AND coalesce(bool_and(
               member_role.rolname = 'vico_forum_owner'
               AND grantor_role.rolname = 'cloud_admin'
               AND m.admin_option AND NOT m.inherit_option AND NOT m.set_option
             ), false)
             FROM pg_auth_members m
             JOIN pg_roles member_role ON member_role.oid = m.member
             JOIN pg_roles grantor_role ON grantor_role.oid = m.grantor
             WHERE m.roleid = pg_roles.oid
           )
           AND (rolname <> 'vico_forum_web' OR NOT rolinherit)
           AND (rolname = 'vico_forum_migrator' OR (
             NOT has_database_privilege(rolname, current_database(), 'CREATE')
             AND NOT has_schema_privilege(rolname, 'public', 'CREATE')
           ))
       ) AS ok
  `);
  if (!row?.ok) throw new Error("blank target contract failed");
}

async function readOnly(client, callback) {
  await client.query("BEGIN READ ONLY");
  try {
    const result = await callback();
    await client.query("ROLLBACK");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  }
}

async function createClient(connectionString) {
  const { Client } = await import("pg");
  return new Client({ connectionString, connectionTimeoutMillis: 10000, query_timeout: 15000 });
}

function assertContext(env, expectedMode) {
  const { GITHUB_REPOSITORY, GITHUB_REF, GITHUB_SHA, GITHUB_RUN_ATTEMPT, EXPECTED_SHA, DATABASE_URL,
    RUNTIME_DATABASE_ROLE, WEB_RUNTIME_DATABASE_ROLE, MIGRATION_DATABASE_ROLE_MEMBERSHIPS,
    BOOTSTRAP_MODE, BOOTSTRAP_CONFIRMATION } = env;
  const mode = BOOTSTRAP_MODE || "verify-only";
  if (GITHUB_REPOSITORY !== "iliya1947/vico-forum" ||
      GITHUB_REF !== "refs/heads/main" || GITHUB_RUN_ATTEMPT !== "1" ||
      !/^[a-f0-9]{40}$/.test(EXPECTED_SHA ?? "") || GITHUB_SHA !== EXPECTED_SHA ||
      mode !== expectedMode ||
      (mode === "migrate" && BOOTSTRAP_CONFIRMATION !== "clean-neon-bootstrap-confirmed") ||
      RUNTIME_DATABASE_ROLE !== RUNTIME || WEB_RUNTIME_DATABASE_ROLE !== WEB ||
      MIGRATION_DATABASE_ROLE_MEMBERSHIPS !== "") throw new Error("invalid launch context");
  return DATABASE_URL;
}

export async function verifyOnly({
  env = process.env, connectClient = createClient, info = console.log, error = console.error,
} = {}) {
  let client;
  let stage = "context";
  try {
    const url = assertContext(env, "verify-only");
    stage = "direct-target";
    assertFirstLaunchDbTarget(url, APPROVED_TARGET);
    stage = "blank-preflight";
    client = await connectClient(url);
    client.on("error", () => {});
    await client.connect();
    await readOnly(client, () => blankPreflight(client));
    info("CLEAN_NEON_BOOTSTRAP mode=verify-only result=passed");
    return true;
  } catch {
    error(`CLEAN_NEON_BOOTSTRAP mode=verify-only stage=${stage} result=failed`);
    return false;
  } finally {
    await client?.end().catch(() => {});
  }
}

export async function bootstrap({
  env = process.env,
  connectClient = createClient,
  runCommand = run,
  info = console.log,
  error = console.error,
} = {}) {
  let client;
  let stage = "context";
  let writeStarted = false;
  try {
    const url = assertContext(env, "migrate");
    stage = "direct-target";
    assertFirstLaunchDbTarget(url, APPROVED_TARGET);
    stage = "metadata";
    runCommand("pnpm", ["db:check"]);
    stage = "blank-preflight";
    client = await connectClient(url);
    client.on("error", () => {});
    await client.connect();
    const { rows: [lock] } = await client.query("SELECT pg_try_advisory_lock(872119, 27652) AS ok");
    if (!lock?.ok) throw new Error("bootstrap already running");
    await readOnly(client, () => blankPreflight(client));
    stage = "migrate";
    writeStarted = true;
    runCommand("pnpm", ["db:migrate"]);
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
    runCommand(process.execPath, [".github/scripts/verify-production-migration.mjs"], {
      PRODUCTION_MIGRATION_PHASE: "post",
    });
    info("CLEAN_NEON_BOOTSTRAP stage=postflight result=passed");
    return true;
  } catch {
    if (writeStarted) {
      let ledger = "unconfirmed";
      try {
        ledger = await readOnly(client, async () => {
          const { rows: [row] } = await client.query(
            "SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS present"
          );
          return row?.present === true ? "present" : row?.present === false ? "absent" : "unconfirmed";
        });
      } catch {
        // An unavailable readback is not evidence that no write took place.
      }
      error(`CLEAN_NEON_BOOTSTRAP stage=${stage} result=failed ledger=${ledger} action=hold-no-retry`);
    } else {
      error(`CLEAN_NEON_BOOTSTRAP stage=${stage} result=failed`);
    }
    return false;
  } finally {
    await client?.end().catch(() => {});
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!(await bootstrap())) process.exitCode = 1;
}
