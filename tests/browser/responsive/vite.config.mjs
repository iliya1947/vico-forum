import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import preview from "../../../app/ui-preview/vite.config";

export default defineConfig({
  ...preview,
  root: fileURLToPath(new URL(".", import.meta.url)),
});
