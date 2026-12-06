
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

if (process.argv.length !== 4) throw new Error("Usage: node build-complaint-ajv-standalone.mjs SCHEMA_MODULE AJV_MODULE");
const bundle = await import(pathToFileURL(resolve(process.argv[2])).href);
const ajvPath = resolve(process.argv[3]);
const require = createRequire(pathToFileURL(ajvPath));
const Ajv = require(ajvPath);
const version = require("../package.json").version;
if (version !== "6.15.0") throw new Error("This exporter is pinned to the exact Ajv 6.15.0 source format");
const asObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
function sort(value) {
  if (Array.isArray(value)) return value.map(sort);
  if (!asObject(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, sort(value[key])]));
}
const stable = value => JSON.stringify(sort(value));
const digest = value => createHash("sha256").update(stable(value)).digest("hex");
const manifest = bundle.complaintReadSchemaProfile.tools.map(name =>
  [name, bundle.complaintReadSchema("input", name), bundle.complaintReadSchema("output", name)]);
assert.equal(digest(manifest), bundle.complaintReadSchemaProfile.expandedSchemasSha256);
assert.equal(digest(manifest), "7a2b5ec27495cde0a1dce0a1c0542cef20ebc3ffcbe77debbf9ff6cb1559eabd");
const keyword = {
  properties: "object", items: "schema", additionalProperties: "schema", not: "schema",
  if: "schema", then: "schema", else: "schema", anyOf: "array", allOf: "array", oneOf: "array",
};
const literals = new Set(["type", "required", "minLength", "maxLength", "const", "pattern", "maxItems", "enum",
  "format", "minimum", "maximum", "uniqueItems", "minItems"]);
function mapSchema(value, child) {
  if (typeof value === "boolean") return value;
  assert(asObject(value));
  return Object.fromEntries(Object.entries(value).map(([key, field]) => {
    if (Object.hasOwn(keyword, key)) {
      if (keyword[key] === "object") {
        assert(asObject(field));
        return [key, Object.fromEntries(Object.entries(field).map(([name, schema]) => [name, child(schema)]))];
      }
      if (keyword[key] === "array") {
        assert(Array.isArray(field));
        return [key, field.map(child)];
      }
      return [key, child(field)];
    }
    assert(literals.has(key), "schema not eligible for reference factoring: " + key);
    if (key === "format") assert.equal(field, "date-time");
    return [key, field];
  }));
}
const counts = new Map();
function count(schema) {
  if (!asObject(schema)) return;
  const key = stable(schema);
  counts.set(key, 1 + (counts.get(key) ?? 0));
  mapSchema(schema, count);
}
for (const [_, input, output] of manifest) { count(input); count(output); }
const registration = new Map();
const definitions = [];
function factor(schema, root = false) {
  if (!asObject(schema)) return schema;
  const key = stable(schema);
  if (registration.has(key)) return { $ref: registration.get(key).id };
  const transformed = mapSchema(schema, child => factor(child));
  if (!root && (key.length < 26 || counts.get(key) < 2)) return transformed;
  const index = definitions.length;
  const def = { id: "urn:local:vico-compiled-schema:" + index, index, schema: transformed };
  definitions.push(def);
  registration.set(key, def);
  return { $ref: def.id };
}
const roots = manifest.map(([name, input, output]) => [name, factor(input, true).$ref, factor(output, true).$ref]);
const ids = new Map(definitions.map(x => [x.id, x]));
function expand(schema, depth = 0) {
  assert(depth <= 32);
  if (!asObject(schema)) return schema;
  if (Object.hasOwn(schema, "$ref")) {
    assert.equal(Object.keys(schema).length, 1);
    const target = ids.get(schema.$ref);
    assert(target);
    return expand(target.schema, depth + 1);
  }
  return mapSchema(schema, child => expand(child, depth + 1));
}
const expanded = roots.map(([name, input, output]) => [name, expand({ $ref: input }), expand({ $ref: output })]);
assert.equal(digest(expanded), digest(manifest));

const ajv = new Ajv({ schemaId: "auto", sourceCode: true, inlineRefs: false, strictKeywords: true,
  strictDefaults: true, coerceTypes: false, useDefaults: false, removeAdditional: false, allErrors: false });
for (const item of definitions) ajv.addSchema(item.schema, item.id);
const checkers = new Map(definitions.map(item => [item.id, ajv.getSchema(item.id)]));
const equal = require("fast-deep-equal");
assert.equal(require("fast-deep-equal/package.json").version, "3.1.3");
const length = require("./compile/ucs2length");
const format = ajv._formats["date-time"];
assert(format instanceof RegExp);
const sourceHeader = { version, expandedSchemasSha256: digest(manifest), scope: bundle.complaintReadSchemaProfile.scope };
const ajvLic = readFileSync(join(dirname(ajvPath), "../LICENSE"), "utf8").trim();
const equalLic = readFileSync(join(dirname(require.resolve("fast-deep-equal")), "LICENSE"), "utf8").trim();
assert(![ajvLic, equalLic].some(v => v.includes("*/")));
const lines = [
  "// Offline-generated Ajv 6 validator candidate. Never compile in the Worker.",
  "// Exact schema digest and fixed six-tool read-only map; validation is not authorization.",
  "/*! Ajv and extracted unicode helper notice:\n" + ajvLic + "\n*/",
  "/*! fast-deep-equal extracted runtime helper notice:\n" + equalLic + "\n*/",
  "export const complaintReadStandaloneSource = Object.freeze(" + JSON.stringify(sourceHeader) + ");",
  "const formats = Object.freeze({ 'date-time': " + format.toString() + " });",
  "const ucs2length = " + length.toString() + ";",
  "const equal = " + equal.toString() + ";",
];
for (const item of definitions) {
  const compiled = checkers.get(item.id);
  assert(compiled && typeof compiled.source?.code === "string" && compiled.schema === item.schema);
  assert(!compiled.$async && compiled.source.defaults.length === 0);
  const bound = [];
  for (const [ref, slot] of Object.entries(compiled.refs)) {
    const dependency = ids.get(ref);
    assert(dependency && dependency.index < item.index && compiled.refVal[slot] === checkers.get(ref));
    bound.push("refVal[" + slot + "] = v" + dependency.index + ";");
  }
  assert.equal(compiled.refVal.length, bound.length + 1);
  lines.push("const v" + item.index + " = (() => { const refVal = []; " + bound.join(" ") + compiled.source.code + " })();");
  // Ajv resolves constant operands through this static schema property.
  if (/\bvalidate\.schema\b/u.test(compiled.source.code))
    lines.push("v" + item.index + ".schema = " + JSON.stringify(item.schema) + ";");
  lines.push("v" + item.index + ".errors = null;");
}
lines.push("const tools = new Map([");
for (const [name, input, output] of roots)
  lines.push("  [" + JSON.stringify(name) + ", { input: v" + ids.get(input).index + ", output: v" + ids.get(output).index + " }],");
lines.push("]);", "export function validateComplaintReadStandalone(direction, tool, value) {",
  '  if (direction !== "input" && direction !== "output") return false;',
  "  try { return tools.get(tool)?.[direction](value) === true; }", "  catch { return false; }", "}", "");
process.stdout.write(lines.join("\n"));
