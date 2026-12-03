import { execFileSync } from "node:child_process";
import type { Plugin } from "vite";

/** Version of the synthetic raw facts/capability schema, independent of UI routes. */
export const FIXTURE_SCHEMA_VERSION = 1;

export function readPreviewSource(directory: string) {
  const git = (...args: string[]) => execFileSync("git", ["-C", directory, ...args], { encoding: "utf8" }).trim();
  const root = git("rev-parse", "--show-toplevel");
  return {
    sourceSha: git("rev-parse", "HEAD"),
    dirty: execFileSync("git", ["-C", root, "status", "--porcelain", "--untracked-files=all", "--", ".",
      ":(exclude)dist", ":(exclude)node_modules", ":(exclude)work", ":(exclude)**/__pycache__/**"], { encoding: "utf8" }).trim().length > 0,
    fixtureSchemaVersion: FIXTURE_SCHEMA_VERSION,
  };
}

export function previewSourcePlugin(directory: string): Plugin {
  const source = readPreviewSource(directory);
  return {
    name: "vico-ui-preview-source",
    resolveId(id) { if (id === "virtual:vico-ui-preview-source") return "\0" + id; },
    load(id) { if (id === "\0virtual:vico-ui-preview-source") return "export default " + JSON.stringify(source); },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "source.json", source: JSON.stringify(source) + "\n" });
    },
  };
}
