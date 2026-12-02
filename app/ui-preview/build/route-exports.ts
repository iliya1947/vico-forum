import ts from "typescript";

const supportedExports = new Set([
  "default", "loader", "action", "clientAction", "middleware", "ErrorBoundary",
  "handle", "shouldRevalidate", "meta", "links", "headers",
]);
const helperExports: Readonly<Record<string, readonly string[]>> = {
  root: ["Layout"], // The shared document adapter owns the embedded document.
  "routes/attachment-download": ["deliverAttachment"],
  "routes/bookmarks": ["bookmarkListCursor"],
  "routes/filters": ["personalFiltersQuery"],
  "routes/home": ["homepagePrivateHeaders"],
  "routes/presence": ["presencePrivateHeaders"],
  "routes/settings": ["settingsPrivateHeaders"],
};

/** Validate source exports before bundling: optimized dynamic-import chunks
 * may also expose minified internal exports needed by other shared modules.
 * Those are not Framework contracts and must not be inspected as such. */
export function assertPreviewRouteExports(id: string, file: string, text: string): void {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const names: string[] = [];
  for (const node of source.statements) {
    if (ts.isExportAssignment(node)) {
      names.push("default");
    } else if (ts.isExportDeclaration(node)) {
      if (node.isTypeOnly) continue;
      if (!node.exportClause || !ts.isNamedExports(node.exportClause)) {
        throw new Error("UI preview cannot inspect wildcard/namespace route export: " + id);
      }
      names.push(...node.exportClause.elements.filter(value => !value.isTypeOnly).map(value => value.name.text));
    } else if (ts.canHaveModifiers(node)) {
      const modifiers = ts.getModifiers(node);
      if (!modifiers?.some(value => value.kind === ts.SyntaxKind.ExportKeyword)
        || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) continue;
      if (modifiers.some(value => value.kind === ts.SyntaxKind.DefaultKeyword)) names.push("default");
      else if (ts.isVariableStatement(node)) {
        for (const declaration of node.declarationList.declarations) {
          if (!ts.isIdentifier(declaration.name)) throw new Error("UI preview cannot inspect destructured route export: " + id);
          names.push(declaration.name.text);
        }
      } else if ("name" in node && node.name && ts.isIdentifier(node.name)) names.push(node.name.text);
      else throw new Error("UI preview cannot inspect route export: " + id);
    }
  }
  for (const name of names) {
    if (!supportedExports.has(name) && !helperExports[id]?.includes(name)) {
      throw new Error("UI preview cannot adapt route export " + name + ": " + id);
    }
  }
}
