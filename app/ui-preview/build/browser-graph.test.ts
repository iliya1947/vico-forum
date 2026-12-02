// @vitest-environment node
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { describe, expect, it } from "vitest";
import { previewBrowserGraphPlugin } from "./browser-graph";

async function bundle(source: string, external: string[] = []) {
  const directory = await mkdtemp(join(tmpdir(), "vico-preview-graph-"));
  try {
    await writeFile(join(directory, "index.html"), '<script type="module" src="/main.js"></script>');
    await writeFile(join(directory, "main.js"), source);
    return await build({
      configFile: false, root: directory, logLevel: "silent",
      plugins: [previewBrowserGraphPlugin()],
      build: { write: false, rolldownOptions: { external } },
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

describe("preview emitted browser graph", () => {
  it("rejects a native dependency even when its import would be tree shaken", async () => {
    await expect(bundle('import { readFileSync } from "node:fs"; console.log("browser");'))
      .rejects.toThrow("server infrastructure is reachable");
  });

  it("rejects an external CDN import instead of relying on network access", async () => {
    const url = "https://example.invalid/runtime.js";
    await expect(bundle('import "' + url + '";', [url])).rejects.toThrow("external import");
  });

  it("permits an ordinary self-contained browser artifact", async () => {
    await expect(bundle('document.body.textContent = "local browser";')).resolves.toBeDefined();
  });
});
