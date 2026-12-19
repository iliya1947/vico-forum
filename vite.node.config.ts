import { fileURLToPath } from "node:url";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig, normalizePath } from "vite";

const entry = normalizePath(fileURLToPath(new URL("./app/entry.server.tsx", import.meta.url)));

// Add the native Node application factory only to the SSR build of this
// separate config. The default Cloudflare build and entrypoint stay unchanged.
export default defineConfig({
  plugins: [{
    name: "vico-node-entry",
    enforce: "pre",
    transform(code, id, options) {
      if (!options?.ssr || normalizePath(id) !== entry) return;
      return {
        code: code + '\nexport { createApplication as createNodeApplication } from "../workers/app";\n',
        map: null,
      };
    },
  }, reactRouter()],
  resolve: { tsconfigPaths: true },
  ssr: { target: "node", resolve: { conditions: ["module", "node", "production"] } },
});
