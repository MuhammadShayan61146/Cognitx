import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

/**
 * Vitest is scoped to pure-logic modules (lib/**, experiments/**).
 * UI component testing is intentionally out of scope for now — see
 * Phase B §24: unit tests cover KLM math, event normalization, state
 * transitions, analytics, and export; UI/E2E testing is optional and
 * deferred to a later phase.
 */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
