import { defineConfig } from "vitest/config";
import { disposableDatabaseUrl } from "./tests/database/disposable-target";

// Configuration is evaluated before any integration test module is imported.
process.env.DATABASE_URL = disposableDatabaseUrl(process.env.DATABASE_URL);

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/database/**/*.test.ts","app/complaints/**/*.dbtest.tsx"],
    testTimeout: 30_000,
  },
});
