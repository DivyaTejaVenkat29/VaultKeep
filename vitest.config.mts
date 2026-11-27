import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    testTimeout: 20000,
    include: ["tests/**/*.test.ts"],
    fileParallelism: false,
    env: { DATABASE_PATH: ":memory:", DEMO_MODE: "true" },
  },
});
