import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Separate from the unit-test config: this suite calls the live Gemini API and
 * writes docs/EVALS.md, so it is opt-in via `pnpm eval` and never runs in CI.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/eval/**/*.eval.ts"],
    fileParallelism: false,
    testTimeout: 300_000,
    hookTimeout: 300_000,
  },
});
