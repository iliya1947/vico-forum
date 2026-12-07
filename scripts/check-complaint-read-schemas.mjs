
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { complaintReadSchema, complaintReadSchemaProfile, createComplaintReadValidator } from "../app/forum-control/complaint-read-schemas.mjs";
if (![5, 6].includes(process.argv.length))
  throw new Error("Usage: node check-complaint-read-schemas.mjs CATALOG_MODULE PROFILE_MODULE AJV_MODULE [FORUM_DELIVERY_MODULE]");
const [catalog, profile, { default: Ajv }] = await Promise.all(
  process.argv.slice(2, 5).map(path => import(pathToFileURL(path).href)));
const names = ["list_complaint_cases", "read_complaint_review", "inspect_decide_complaint",
  "prepare_task", "read_task_status", "read_request_status"];
const scopes = [{ type: "oauth2", scopes: ["forum.control.read"] }];
assert.deepEqual(complaintReadSchemaProfile.tools, names);
assert.equal(complaintReadSchemaProfile.scope, "forum.control.read");
assert.equal(complaintReadSchemaProfile.id, profile.complaintsFirstReadProfile.id);
if (process.argv[5]) {
  const { forumControlLedgerTools } = await import(pathToFileURL(process.argv[5]).href);
  assert.deepEqual([...forumControlLedgerTools, "read_request_status"], names);
}
const retained = new Map(catalog.listToolsForScopes(["forum.control.read"]).map(t => [t.name, t]));
const privateTools = profile.readProfileTools(profile.complaintsFirstReadProfile);
assert.deepEqual(privateTools.map(tool => tool.name), names);
const ordered = value => value === null || typeof value !== "object" ? value :
  Array.isArray(value) ? value.map(ordered) :
  Object.fromEntries(Object.keys(value).sort().map(k => [k, ordered(value[k])]));
const canonical = v => JSON.stringify(ordered(v));
const manifest = [];
for (const tool of privateTools) {
  assert.deepEqual(tool._meta.securitySchemes, scopes);
  const input = complaintReadSchema("input", tool.name);
  const output = complaintReadSchema("output", tool.name);
  assert.equal(canonical(input), canonical(tool.inputSchema));
  assert.equal(canonical(output), canonical(tool.outputSchema));
  assert.equal(canonical(output), canonical(retained.get(tool.name).outputSchema));
  manifest.push([tool.name, input, output]);
}
assert.equal(createHash("sha256").update(canonical(manifest)).digest("hex"), complaintReadSchemaProfile.expandedSchemasSha256);
assert.equal(complaintReadSchema("input", "pin_topic"), null);
assert.equal(complaintReadSchema("extra", "prepare_task"), null);
const copy = complaintReadSchema("input", "read_task_status");
copy.properties.cursor = {};
assert.equal(Object.hasOwn(complaintReadSchema("input", "read_task_status").properties, "cursor"), false);

const compiler = new Ajv({ schemaId: "auto", strictKeywords: true, strictDefaults: true,
  coerceTypes: false, useDefaults: false, removeAdditional: false, allErrors: false });
let compiled = 0;
const validate = createComplaintReadValidator(schema => {
  compiled++;
  return compiler.compile(schema);
});
assert.equal(compiled, 12);
const id = "10000000-0000-4000-8000-000000000001";
const rejected = { requestId: id, status: "denied", code: "synthetic" };
const single = { mode: "single", targets: [{ steps: [id] }] };
const accepts = (direction, name, good, bad) => {
  const goodSnapshot = structuredClone(good);
  const badSnapshot = structuredClone(bad);
  assert.equal(validate(direction, name, good), true, name + " legitimate " + direction);
  assert.equal(validate(direction, name, bad), false, name + " invalid " + direction);
  assert.deepEqual(good, goodSnapshot);
  assert.deepEqual(bad, badSnapshot);
};
accepts("input", "list_complaint_cases", { page: 1 }, { page: "1" });
accepts("input", "read_complaint_review", { caseId: "case" }, { caseId: "case", actor: "owner" });
accepts("input", "inspect_decide_complaint", { caseId: "case", reasoning: "synthetic", outcome: "confirmed" },
  { caseId: "case", reasoning: "synthetic", outcome: "write-anything" });
accepts("input", "prepare_task", single, { ...single, mode: "bulk" });
assert.equal(validate("input", "prepare_task", { mode: "single", targets: [{ steps: [id, id] }] }), false);
assert.equal(validate("input", "prepare_task", { mode: "single", targets: [{ steps: [id] }, { steps: [id] }] }), false);
assert.equal(validate("input", "prepare_task", { mode: "single", targets: [{ steps: [] }] }), false);
accepts("input", "read_task_status", { taskId: id }, { taskId: id, cursor: "next" });
accepts("input", "read_request_status", { requestId: id }, { requestId: id + "\n" });
for (const tool of names.slice(0, 3)) {
  const op = tool === "inspect_decide_complaint" ? "decide_complaint" : tool;
  accepts("output", tool, { ...rejected, op }, { ...rejected, op: "wrong_tool" });
}
for (const tool of names.slice(3, 5))
  accepts("output", tool, rejected, { ...rejected, privatePayload: true });
const pending = { requestId: id, status: "pending", transport: "pending", code: "synthetic" };
accepts("output", "read_request_status", pending, { ...pending, transport: "guessed" });
assert.equal(validate("input", "pin_topic", {}), false);
assert.equal(validate("constructor", "prepare_task", single), false);
console.log("exact six-tool profile: pinned byte/semantic parity, closed shapes, pure Ajv validation");
