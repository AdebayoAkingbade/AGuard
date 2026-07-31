import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const projectRoot = fileURLToPath(new URL("../..", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@aguard/domain": resolve(projectRoot, "packages/domain/src/index.ts"),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
  },
});
