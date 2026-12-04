import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

const workflow = fs.readFileSync(new URL("../workflows/ci.yml", import.meta.url), "utf8");
const head = "a".repeat(40);
const base = "feature/accepted-predecessor";

function job(name) {
  const start = workflow.indexOf("\n  " + name + ":\n");
  assert.ok(start >= 0, "Missing CI job " + name);
  const rest = workflow.slice(start + 1);
  // Only two-space job headers end a job; step/settings indentation is deeper.
  const boundary = rest.search(/\n {2}[^ ]/u);
  return boundary < 0 ? rest : rest.slice(0, boundary);
}

function resolveContext(source, pr, expected = {}, apiExit = 0) {
  const step = source.match(/ {6}- name: Resolve exact PR context\n([\s\S]*?)\n {6}- name: Checkout verified PR head/u);
  assert.ok(step, "Expected resolver immediately before explicit checkout");
  const script = step[1].split("        run: |\n")[1];
  assert.ok(script, "Missing resolver shell");
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "vico-ci-head-"));
  try {
    const output = path.join(directory, "output");
    fs.writeFileSync(output, "");
    fs.writeFileSync(path.join(directory, "gh"), `#!/usr/bin/env node
if (process.argv.slice(2).join(" ") !== "api repos/example/forum/pulls/418") process.exit(90);
process.stdout.write(process.env.CI_TEST_PR_JSON);
process.exit(Number(process.env.CI_TEST_API_EXIT));
`, { mode: 0o755 });
    const result = spawnSync("bash", ["-e", "-o", "pipefail", "-c", script.replace(/^ {10}/gmu, "")], {
      encoding: "utf8",
      env: {
        ...process.env, PATH: directory + path.delimiter + process.env.PATH,
        GH_REPO: "example/forum", PR_NUMBER: "418", EXPECTED_HEAD_SHA: head,
        EXPECTED_BASE_REF: base, GITHUB_OUTPUT: output,
        CI_TEST_PR_JSON: JSON.stringify(pr), CI_TEST_API_EXIT: String(apiExit), ...expected,
      },
    });
    return { status: result.status, output: fs.readFileSync(output, "utf8") };
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

for (const name of ["checks", "database"]) {
  const source = job(name);
  test(name + " resolves both label and manual events before a single pinned checkout", () => {
    assert.match(source, /if: github\.event_name == 'workflow_dispatch' \|\| github\.event\.label\.name == 'run:ci'/u);
    assert.match(source, /PR_NUMBER:.*inputs\.pr_number.*github\.event\.pull_request\.number/u);
    assert.match(source, /EXPECTED_HEAD_SHA:.*inputs\.head_sha.*github\.event\.pull_request\.head\.sha/u);
    assert.match(source, /EXPECTED_BASE_REF:.*inputs\.base_ref.*github\.event\.pull_request\.base\.ref/u);
    assert.equal((source.match(/uses: actions\/checkout@/gu) ?? []).length, 1);
    assert.match(source, /ref: \$\{\{ steps\.pr-context\.outputs\.head_sha \}\}/u);
    assert.doesNotMatch(source, /ref:.*github\.(?:ref|sha)/u);
    const resolver = source.slice(source.indexOf("- name: Resolve exact PR context"), source.indexOf("- name: Checkout verified PR head"));
    assert.doesNotMatch(resolver, /\n {8}if:/u);
  });

  test(name + " exports the verified head and actual base for an open PR", () => {
    assert.deepEqual(resolveContext(source, { state: "open", head: { sha: head }, base: { ref: base } }),
      { status: 0, output: "head_sha=" + head + "\nbase_ref=" + base + "\n" });
  });

  for (const [label, pr, expected, apiExit] of [
    ["moved head", { state: "open", head: { sha: "b".repeat(40) }, base: { ref: base } }],
    ["closed PR", { state: "closed", head: { sha: head }, base: { ref: base } }],
    ["retargeted base", { state: "open", head: { sha: head }, base: { ref: "main" } }],
    ["missing head", { state: "open", base: { ref: base } }],
    ["missing base", { state: "open", head: { sha: head } }],
    ["missing expected head", { state: "open", head: { sha: head }, base: { ref: base } }, { EXPECTED_HEAD_SHA: "" }],
    ["GitHub API failure", {}, {}, 1],
  ]) {
    test(name + " rejects " + label + " without publishing checkout outputs", () => {
      const result = resolveContext(source, pr, expected, apiExit);
      assert.notEqual(result.status, 0);
      assert.equal(result.output, "");
    });
  }
}

test("migration verification consumes the resolved base with complete repository history", () => {
  assert.match(job("checks"), /fetch-depth: 0/u);
  assert.match(job("checks"), /VICO_CI_BASE_REF: \$\{\{ steps\.pr-context\.outputs\.base_ref \}\}/u);
  assert.match(job("checks"), /GITHUB_BASE_REF="\$VICO_CI_BASE_REF" node \.github\/scripts\/verify-migration-history\.mjs/u);
  assert.match(job("checks"), /node --test \.github\/scripts\/ci-exact-head\.test\.mjs/u);
});
