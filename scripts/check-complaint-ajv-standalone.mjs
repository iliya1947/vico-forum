
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

if (process.argv.length !== 7) throw new Error("Usage: node check-complaint-ajv-standalone.mjs SCHEMA_MODULE AJV_MODULE ACORN_MODULE ESLINT_SCOPE_MODULE STATIC_MODULE");
const [schemaPath, ajvPath, acornPath, scopePath, staticPath] = process.argv.slice(2).map(p => resolve(p));
const tools = await import(pathToFileURL(schemaPath).href);
const require = createRequire(import.meta.url);
const Ajv = require(ajvPath), acorn = require(acornPath), scopes = require(scopePath);
const text = readFileSync(staticPath, "utf8");
const ast = acorn.parse(text, { sourceType: "module", ecmaVersion: 2022, ranges: true });
const scope = scopes.analyze(ast, { sourceType: "module", ecmaVersion: 2022 });
const globals = [...new Set(scope.globalScope.through.map(ref => ref.identifier.name))].sort();
assert.deepEqual(globals, ["Array", "Map", "Object", "RegExp"]);
const stack = [ast];
while (stack.length) {
  const node = stack.pop();
  assert.notEqual(node.type, "ImportDeclaration");
  assert.notEqual(node.type, "ImportExpression");
  if (node.type === "CallExpression" || node.type === "NewExpression") {
    if (node.callee.type === "MemberExpression") {
      assert.notEqual(node.callee.property.name, "constructor");
      assert.notEqual(node.callee.property.value, "constructor");
    }
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) stack.push(...value.filter(x => x && typeof x.type === "string"));
    else if (value && typeof value.type === "string") stack.push(value);
  }
}
assert.match(text, /Ajv and extracted unicode helper notice/);
assert.match(text, /fast-deep-equal extracted runtime helper notice/);
const ajv = new Ajv({ schemaId: "auto", strictKeywords: true, strictDefaults: true,
  coerceTypes: false, useDefaults: false, removeAdditional: false, allErrors: false });
const id = "10000000-0000-4000-8000-000000000001";
const rejected = { requestId: id, status: "denied", code: "synthetic" };
const pending = { requestId: id, status: "pending", transport: "pending", code: "synthetic" };
const inspectionArgs = { caseId: "case", reasoning: "synthetic", outcome: "confirmed" };
const listResult = { requestId: id, status: "read-ok", code: "overview", op: "list_complaint_cases",
  result: { source: "combined", coverage: "complete", observedAt: "2026-11-28T11:59:59.000Z", nextCursor: null,
    projection: { total: 0, page: 1, hasMore: false, pageLimitReached: false, cases: [] } } };
const inspection = { inspectionId: id, op: "decide_complaint", args: inspectionArgs,
  observedAt: "2026-11-28T11:59:59.000Z", target: { kind: "complaint-case", id: "case" },
  summary: "synthetic", preconditions: [{ name: "caseVersion", value: 1 }], consequences: ["synthetic"] };
const inspectionResult = { requestId: id, status: "read-ok", code: "inspection", op: "decide_complaint", inspection };
const taskResult = { requestId: id, status: "read-ok", code: "prepared",
  task: { taskId: id, digest: "a".repeat(64), mode: "single", totalTargets: 1, nextCursor: null,
    targets: [{ targetIndex: 0, steps: [inspection] }] } };
const published = { requestId: id, status: "read-ok", code: "prepared", transport: "published", receipt: taskResult };
const fixture = [
  ["list_complaint_cases", { page: 1 }, [{ ...rejected, op: "list_complaint_cases" }, listResult]],
  ["read_complaint_review", { caseId: "case" }, [{ ...rejected, op: "read_complaint_review" }]],
  ["inspect_decide_complaint", inspectionArgs, [{ ...rejected, op: "decide_complaint" }, inspectionResult]],
  ["prepare_task", { mode: "single", targets: [{ steps: [id] }] }, [rejected, taskResult]],
  ["read_task_status", { taskId: id }, [rejected, taskResult]],
  ["read_request_status", { requestId: id }, [pending, published]],
];
assert.deepEqual(fixture.map(vec => vec[0]), tools.complaintReadSchemaProfile.tools);
const tests = [];
function add(direction, tool, value, check, expect) {
  const original = structuredClone(value);
  let actual;
  try { actual = check(value) === true; } catch { actual = false; }
  if (expect !== undefined) assert.equal(actual, expect, direction + ":" + tool + ":" + JSON.stringify(value).slice(0, 155));
  assert.deepEqual(value, original);
  tests.push([direction, tool, value, actual]);
}
function mutate(value) {
  const invalids = [null, false, 17, "any", [], {}, { ...value, attackerField: "synthetic" },
    JSON.parse('{"__proto__":{"escaped":true}}'), { ...value, valueOf: 1 }, { ...value, toString: false }];
  for (const key of Object.keys(value)) {
    const deleted = { ...value };
    delete deleted[key];
    invalids.push(deleted);
    for (const bad of [null, "", "x", 0, 1.5, [], {}, true])
      invalids.push({ ...value, [key]: bad });
  }
  return invalids;
}
for (const [tool, input, outputs] of fixture) {
  for (const [direction, corpus] of [["input", [input]], ["output", outputs]]) {
    const v = ajv.compile(tools.complaintReadSchema(direction, tool));
    for (const item of corpus) {
      add(direction, tool, item, v, true);
      for (const invalid of mutate(item)) add(direction, tool, invalid, v);
    }
    if (direction === "input" && tool === "prepare_task") {
      add(direction, tool, { mode: "single", targets: [{ steps: [id, id] }] }, v, false);
      add(direction, tool, { ...input, mode: "bulk" }, v, false);
    }
    if (direction === "input" && tool === "read_task_status")
      add(direction, tool, { taskId: id, cursor: "next" }, v, false);
    if (direction === "output" && tool === "read_request_status") {
      add(direction, tool, { ...published, receipt: { ...published.receipt, task:
        { ...published.receipt.task, targets: [{ targetIndex: 0, steps: [{ ...inspection, observedAt: "invalid" }] }] } } }, v);
    }
  }
}
tests.push(["output", "write_tool", published, false], ["constructor", "prepare_task", rejected, false]);
const execution = spawnSync(process.execPath, ["--disallow-code-generation-from-strings", "--input-type=module", "-e", `
  import assert from "node:assert/strict";
  import { readFileSync } from "node:fs";
  const {validateComplaintReadStandalone, complaintReadStandaloneSource} = await import(${JSON.stringify(pathToFileURL(staticPath).href)});
  assert.equal(complaintReadStandaloneSource.expandedSchemasSha256, ${JSON.stringify(tools.complaintReadSchemaProfile.expandedSchemasSha256)});
  const tests = JSON.parse(readFileSync(0, "utf8"));
  for (const [direction, tool, value, expected] of tests) {
    const original = structuredClone(value);
    assert.equal(validateComplaintReadStandalone(direction, tool, value), expected,
      direction + ":" + tool + ":" + JSON.stringify(value).slice(0, 180));
    assert.deepEqual(value, original);
  }
  console.log(tests.length);
`], { input: JSON.stringify(tests), encoding: "utf8", maxBuffer: 1024 * 1024 });
assert.equal(execution.status, 0, execution.stderr || execution.error?.message);
assert.equal(Number(execution.stdout), tests.length);
console.log("Standalone fixed six-tool differential: " + tests.length + " checks; no code generation or runtime imports in artifact");
