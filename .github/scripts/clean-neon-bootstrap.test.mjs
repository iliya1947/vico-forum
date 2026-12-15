import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { bootstrap, verifyOnly } from "./clean-neon-bootstrap.mjs";

const sha = "a".repeat(40);
const env = {
  GITHUB_REPOSITORY: "iliya1947/vico-forum", GITHUB_REF: "refs/heads/main",
  GITHUB_SHA: sha, EXPECTED_SHA: sha, GITHUB_RUN_ATTEMPT: "1",
  DATABASE_URL: "postgresql://vico_forum_migrator:SYNTHETIC@ep-nameless-sky-bghjsv5f.c-9.eu-central-1.aws.neon.tech/vico_forum?sslmode=require",
  RUNTIME_DATABASE_ROLE: "vico_forum_runtime", WEB_RUNTIME_DATABASE_ROLE: "vico_forum_web",
  MIGRATION_DATABASE_ROLE_MEMBERSHIPS: "",
};
const migrate = { BOOTSTRAP_MODE: "migrate", BOOTSTRAP_CONFIRMATION: "clean-neon-bootstrap-confirmed" };
function fake(overrides = {}, actorOK = true, failMigration = false) {
  const calls = [], messages = [];
  return { calls, messages, args: {
    env: { ...env, ...overrides },
    connectClient: async () => ({
      on() {}, async connect() { calls.push("connect"); }, async end() { calls.push("end"); },
      async query(sql) {
        if (sql.includes("current_database() = 'vico_forum'")) {
          calls.push("identity+ACL");
          return { rows: [{ ok: actorOK }] };
        }
        calls.push(sql);
        return { rows: [{ ok: true, present: true }] };
      },
    }),
    runCommand: (_command, [arg]) => {
      calls.push(arg);
      if (failMigration && arg === "db:migrate") throw Error("SYNTHETIC");
    },
    info: s => messages.push(s), error: s => messages.push(s),
  }};
}
for (const overrides of [{}, { BOOTSTRAP_MODE: "" }, { BOOTSTRAP_MODE: "verify-only" }]) {
  test("verify-only rolls back and runs no subprocess, lock, migration or grant: " + JSON.stringify(overrides), async () => {
    const f = fake(overrides);
    assert.equal(await verifyOnly(f.args), true);
    assert.deepEqual(f.calls, ["connect","BEGIN READ ONLY","identity+ACL","ROLLBACK","end"]);
    assert.deepEqual(f.messages, ["CLEAN_NEON_BOOTSTRAP mode=verify-only result=passed"]);
  });
}
test("write entrypoint refuses implicit mode even with write confirmation", async () => {
  const f = fake({ BOOTSTRAP_CONFIRMATION: migrate.BOOTSTRAP_CONFIRMATION });
  assert.equal(await bootstrap(f.args), false);
  assert.deepEqual(f.calls, []);
});
test("write entrypoint refuses explicit migrate without confirmation", async () => {
  const f = fake({ BOOTSTRAP_MODE: "migrate" });
  assert.equal(await bootstrap(f.args), false);
  assert.deepEqual(f.calls, []);
});
test("wrong target or stale expected SHA stops before opening a connection", async () => {
  for (const overrides of [{ DATABASE_URL: env.DATABASE_URL.replace("bghjsv5f.", "bghjsv5f-pooler.") }, { EXPECTED_SHA: "b".repeat(40) }]) {
    const f = fake(overrides);
    assert.equal(await verifyOnly(f.args), false);
    assert.deepEqual(f.calls, []);
  }
});
test("wrong actor/ACL rolls back before any writes in both modes", async () => {
  for (const [entrypoint, overrides] of [[verifyOnly, {}], [bootstrap, migrate]]) {
    const f = fake(overrides, false);
    assert.equal(await entrypoint(f.args), false);
    assert.deepEqual(f.calls.slice(-4), ["BEGIN READ ONLY","identity+ACL","ROLLBACK","end"]);
    assert.ok(!f.calls.includes("db:migrate"));
  }
});
test("migrate is allowed only with the exact explicit mode and confirmation", async () => {
  const f = fake(migrate);
  assert.equal(await bootstrap(f.args), true);
  assert.ok(f.calls.indexOf("db:migrate") > f.calls.indexOf("ROLLBACK"));
  assert.ok(f.calls.some(s => s.startsWith("GRANT SELECT")));
});
test("failure during migration triggers read-only readback, never retry or grants", async () => {
  const f = fake(migrate, true, true);
  assert.equal(await bootstrap(f.args), false);
  assert.equal(f.calls.filter(s => s === "db:migrate").length, 1);
  assert.equal(f.calls.at(-4), "BEGIN READ ONLY");
  assert.ok(f.calls.at(-3).includes("to_regclass"));
  assert.deepEqual(f.calls.slice(-2), ["ROLLBACK","end"]);
  assert.deepEqual(f.messages, ["CLEAN_NEON_BOOTSTRAP stage=migrate result=failed ledger=present action=hold-no-retry"]);
});
test("workflow has two positive mode conditions and separate entrypoints", () => {
  const y = readFileSync(new URL("../workflows/clean-neon-bootstrap.yml", import.meta.url), "utf8");
  assert.match(y, /default: verify-only/);
  const [, verify] = y.split("  verify:\n");
  const [a,b] = verify.split("  bootstrap:\n");
  assert.match(a, /if: .*inputs.mode == 'verify-only'/);
  assert.match(a, /verify-clean-neon.mjs/);
  assert.doesNotMatch(a, /run: .*clean-neon-bootstrap.mjs/);
  assert.match(b, /if: .*inputs.mode == 'migrate'/);
  assert.match(b, /run: .*clean-neon-bootstrap.mjs/);
});
