// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

/** Audit guard for production entry points, not a replacement for reviewing
 * a new account consumer. Test/fixture injection remains outside production.
 */
it("keeps repository Workers AI and translation construction behind the shared account factories", () => {
  const consumers: Record<string, string[]> = { WorkersAiProvider: [], CloudflareM2m100TranslationProvider: [] };
  function walk(directory: string) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) { walk(path); continue; }
      if (!/\.(?:ts|tsx|mjs)$/u.test(path) || /\.(?:test|dbtest)\./u.test(path)) continue;
      const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);
      const aliases = new Map<string, string>();
      for (const statement of source.statements) {
        if (!ts.isImportDeclaration(statement)) continue;
        const bindings = statement.importClause?.namedBindings;
        if (bindings && ts.isNamedImports(bindings)) for (const name of bindings.elements) {
          const original = (name.propertyName ?? name.name).text;
          if (original in consumers) aliases.set(name.name.text, original);
        }
      }
      function visit(node: ts.Node) {
        if (ts.isNewExpression(node) && ts.isIdentifier(node.expression)) {
          const original = aliases.get(node.expression.text);
          if (original) consumers[original].push(path);
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  }
  for (const root of ["app", "workers", "scripts"]) walk(root);
  expect(consumers.CloudflareM2m100TranslationProvider).toEqual(["app/consultant/workers-ai-account.server.ts"]);
  expect(consumers.WorkersAiProvider.sort()).toEqual(["app/consultant/workers-ai-account.server.ts", "workers/user-ai.ts"]);
});

it("pins every User AI acceptance checkout to the exact PR head with a dispatch SHA fallback", () => {
  for (const stage of ["u2", "u4", "u5", "u6"]) {
    const workflow = readFileSync(`.github/workflows/user-ai-${stage}-browser.yml`, "utf8");
    expect(workflow).toMatch(/uses: actions\/checkout@[^\n]+\n\s+with:\n\s+ref: \$\{\{ github\.event_name == 'pull_request' && github\.event\.pull_request\.head\.sha \|\| github\.sha \}\}/u);
  }
});

it("wires the coherent native pre-egress fence into the sole interactive production factory", () => {
  const factory = readFileSync("workers/user-ai.ts", "utf8");
  expect(factory).toContain("request.signal, keepAlive, requestUserAiEgressFence(deps, session, () => initial)");
});
