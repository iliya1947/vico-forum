
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";

const readScope = "forum.control.read";
const profileId = "complaints-first-read-v1";
const sourceCommit = "0aa65a8c8a3adadb5fb629989ebf3f3519216ef3";
const catalogSha256 = "65178584bec4b536ac7cdca82f45054aae84d0333d672e68d636f3dde2dd008b";
const names = ["list_complaint_cases", "read_complaint_review", "inspect_decide_complaint",
  "prepare_task", "read_task_status", "read_request_status"];
if (process.argv.length !== 4) throw new Error("Usage: node build-complaint-read-schemas.mjs CATALOG_MODULE PRIVATE_PROFILE_MODULE > bundle");
const catalogPath = pathToFileURL(process.argv[2]);
const metadata = JSON.parse(readFileSync(new URL("./source.json", catalogPath), "utf8"));
const catalog = gunzipSync(readFileSync(new URL("./tools.json.gz", catalogPath)), { maxOutputLength: 2_000_000 });
if (metadata.sourceCommit !== sourceCommit || metadata.catalogSha256 !== catalogSha256 ||
    metadata.readScope !== readScope || createHash("sha256").update(catalog).digest("hex") !== catalogSha256)
  throw new Error("Catalogue bytes do not match pinned source");
const parse = JSON.parse(catalog.toString("utf8"));
const profile = await import(pathToFileURL(process.argv[3]).href);
const readers = parse.filter(t => t._meta?.securitySchemes?.[0]?.scopes?.[0] === readScope);
const raw = new Map(readers.map(tool => [tool.name, tool]));
if (raw.size !== readers.length) throw new Error("Duplicate catalogue tool");
const selected = profile.readProfileTools(profile.complaintsFirstReadProfile);
if (profile.complaintsFirstReadProfile.id !== profileId ||
    JSON.stringify(selected.map(tool => tool.name)) !== JSON.stringify(names)) throw new Error("Unexpected profile");

function normalize(value) {
  if (Array.isArray(value)) return value.map(normalize);
  if (value !== null && typeof value === "object") {
    if (Object.hasOwn(value, "$") || Object.hasOwn(value, "__proto__"))
      throw new Error("Unexpected reserved bundle property");
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, normalize(value[key])]));
  }
  return value;
}
const stable = value => JSON.stringify(normalize(value));
const expanded = selected.map(tool => {
  const original = raw.get(tool.name);
  if (!original || stable(tool._meta.securitySchemes) !== stable([{ type: "oauth2", scopes: [readScope] }]) ||
      stable(tool.outputSchema) !== stable(original.outputSchema)) throw new Error("Unpinned tool output/scope");
  let expected = original.inputSchema;
  if (tool.name === "prepare_task") {
    const single = expected.allOf[0].anyOf.filter(s => JSON.stringify(s.properties?.mode?.enum) === '["single"]');
    if (single.length !== 1 || single[0].properties.targets.maxItems !== 1 ||
        single[0].properties.targets.items.properties.steps.maxItems !== 1)
      throw new Error("Unpinned single target/inspection contract");
    expected = single[0];
  }
  if (tool.name === "read_task_status")
    expected = { type: "object", additionalProperties: false, properties: { taskId: expected.properties.taskId },
      required: ["taskId"] };
  if (stable(tool.inputSchema) !== stable(expected)) throw new Error("Unpinned tool input");
  return [tool.name, normalize(tool.inputSchema), normalize(tool.outputSchema)];
});
const sha256 = createHash("sha256").update(stable(expanded)).digest("hex");
const shapes = [];
const interned = new Map();
function compact(value) {
  if (value === null || typeof value !== "object") return value;
  const encoded = Array.isArray(value) ? value.map(compact) :
    Object.fromEntries(Object.entries(value).map(([key, item]) => [key, compact(item)]));
  const text = JSON.stringify(encoded);
  if (text.length <= 26) return encoded;
  if (!interned.has(text)) {
    interned.set(text, shapes.length);
    shapes.push(text);
  }
  return { $: interned.get(text) };
}
const roots = expanded.map(([name, input, output]) => [name, compact(input), compact(output)]);
console.log(`// Generated static schemas; do not hand-edit the interned shapes.
// Public source reference: ${sourceCommit}, exact complaint read catalogue slice.
// Internal $ markers are encoding only and are removed before handing schemas to a compiler.
// Array rows deliberately retain ordering; tool output schemas are unchanged from the source.
export const complaintReadSchemaProfile = Object.freeze({
  id: "${profileId}", scope: "${readScope}",
  sourceCommit: "${sourceCommit}",
  catalogSha256: "${catalogSha256}",
  expandedSchemasSha256: "${sha256}",
  tools: Object.freeze(${JSON.stringify(names)}),
});
const definitions = [
  ${shapes.join(",\n  ")},
];
const entries = [
  ${roots.map(row => JSON.stringify(row)).join(",\n  ")},
];
const roots = new Map(entries.map(([name, input, output]) => [name, { input, output }]));
function expand(value) {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(expand);
  if (Object.hasOwn(value, "$")) return expand(definitions[value.$]);
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, expand(child)]));
}

/** Return an independent JSON Schema copy for the trusted host. Null for anything outside the profile. */
export function complaintReadSchema(direction, tool) {
  if (direction !== "input" && direction !== "output") return null;
  const item = roots.get(tool);
  return item ? expand(item[direction]) : null;
}

/**
 * Trusted composition supplies its own synchronous, nonmutating draft-07 schema compiler;
 * precompile or use an evaluator suitable for the target Worker before any activation.
 * No runtime validator library, code generation, authorization or route mounting here.
 */
export function createComplaintReadValidator(compile) {
  if (typeof compile !== "function") throw new TypeError("A native schema compiler is required");
  const compiled = new Map();
  for (const name of complaintReadSchemaProfile.tools) {
    const input = compile(complaintReadSchema("input", name), "input", name);
    const output = compile(complaintReadSchema("output", name), "output", name);
    if (typeof input !== "function" || typeof output !== "function")
      throw new TypeError("Native schema compiler must return synchronous checkers");
    compiled.set(name, { input, output });
  }
  return (direction, tool, value) => {
    if (direction !== "input" && direction !== "output") return false;
    return compiled.get(tool)?.[direction](value) === true;
  };
}
`);
