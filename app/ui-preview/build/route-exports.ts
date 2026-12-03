import ts from "typescript";

const supportedExports = new Set([
  "default", "loader", "action", "clientLoader", "clientAction", "middleware", "clientMiddleware", "ErrorBoundary",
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

// Only this Framework-owned document shell is intentionally adapted rather than
// mounted. Reject changes to its structure; shared product UI belongs in App
// or an ordinary route. Compare the declaration's tokens, not file formatting.
const supportedRootLayout = "export function Layout({ children }: { children: ReactNode }) {\n  const documentLocale = rootDocumentLocale(useMatches());\n  return (\n    <html lang={documentLocale.lang} dir={documentLocale.dir} suppressHydrationWarning>\n      <head>\n        <meta charSet=\"utf-8\" />\n        <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n        <Meta />\n        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />\n        <Links />\n      </head>\n      <body>{children}<ScrollRestoration /><Scripts /></body>\n    </html>\n  );\n}";
function layoutTokens(source: ts.SourceFile, node: ts.Node): string {
  const tokens: string[] = [];
  function visit(value: ts.Node) {
    const children = value.getChildren(source);
    if (children.length) children.forEach(visit);
    else if (value.kind !== ts.SyntaxKind.JsxText || value.getText(source).trim()) {
      const text = value.getText(source);
      if (text.trim()) tokens.push(String(value.kind) + ":" + text);
    }
  }
  visit(node);
  return JSON.stringify(tokens);
}
function assertRootLayout(source: ts.SourceFile) {
  const expected = ts.createSourceFile("root.tsx", supportedRootLayout, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const layout = source.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === "Layout");
  if (!layout || layoutTokens(source, layout) !== layoutTokens(expected, expected.statements[0]!)) {
    throw new Error("UI preview cannot adapt changed root Layout: move shared UI into root App or update the document adapter explicitly");
  }
}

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
  if (id === "root" && names.includes("Layout")) assertRootLayout(source);
  for (const name of names) {
    if (!supportedExports.has(name) && !helperExports[id]?.includes(name)) {
      throw new Error("UI preview cannot adapt route export " + name + ": " + id);
    }
  }
}
