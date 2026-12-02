import type { Plugin } from "vite";

/** Fail on reachable server infrastructure, including modules tree-shaken out
 * of the artifact. P4 also verifies all actual network traffic in Chromium. */
export function previewBrowserGraphPlugin(): Plugin {
  return {
    name: "vico-ui-preview-browser-graph",
    apply: "build",
    generateBundle(_options, bundle) {
      const forbidden = [...this.getModuleIds()].filter(id => {
        const normalized = id.replaceAll("\\", "/");
        return /(?:^|\0)(?:node:|cloudflare:)/u.test(normalized)
          || normalized.includes("__vite-browser-external")
          || /\/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?(?:pg|pg-pool|pg-connection-string)\//u.test(normalized)
          || /\/db\/(?:hyperdrive-[^/]+|postgres-deadlines)\.ts$/u.test(normalized);
      });
      if (forbidden.length) this.error("UI preview server infrastructure is reachable:\n" + forbidden.join("\n"));
      for (const output of Object.values(bundle)) {
        if (output.type !== "chunk") continue;
        for (const dependency of [...output.imports, ...output.dynamicImports]) {
          if (/^(?:https?:)?\/\//u.test(dependency)) this.error("UI preview external import: " + dependency);
        }
      }
    },
  };
}
