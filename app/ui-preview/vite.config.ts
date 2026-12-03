import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import routes from "../routes";
import { THEME_BOOTSTRAP_SCRIPT } from "../theme";
import { previewRoutesPlugin } from "./build/route-modules";
import { previewBrowserGraphPlugin } from "./build/browser-graph";
import { previewSourcePlugin } from "./build/source";

const root = dirname(fileURLToPath(import.meta.url));
export default defineConfig({
  root,
  base: "./",
  plugins: [
    {
      name: "vico-ui-preview-shared-document-bootstrap",
      transformIndexHtml() {
        return [{ tag: "script", attrs: { "data-vico-preview-theme-bootstrap": "" },
          children: THEME_BOOTSTRAP_SCRIPT, injectTo: "head-prepend" }];
      },
    },
    previewRoutesPlugin(routes, resolve(root, "..")),
    previewBrowserGraphPlugin(),
    previewSourcePlugin(root),
  ],
  build: { outDir: resolve(root, "../../dist/ui-preview"), emptyOutDir: true },
});
