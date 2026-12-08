import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

// The app only ever calls relative /api URLs. In dev, Vite forwards them
// to the Flask API (compose sets API_PROXY=http://api:8000).
const apiTarget = process.env["API_PROXY"] ?? "http://localhost:8000";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: { "/api": { target: apiTarget, changeOrigin: false } },
    // Bind mounts on Docker Desktop do not send file events.
    watch: { usePolling: process.env["CHOKIDAR_USEPOLLING"] === "true" },
  },
  test: {
    environment: "jsdom",
    // Playwright specs (e2e/) run with `npm run test:e2e`, not here.
    exclude: [...configDefaults.exclude, "e2e/**"],
    setupFiles: ["./src/test/setup.ts"],
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      // main.tsx only mounts the app; test helpers are not product code.
      exclude: [
        "src/main.tsx",
        "src/**/*.d.ts",
        "src/test/**",
        "src/**/*.test.{ts,tsx}",
      ],
      reporter: ["text", "lcov"],
      thresholds: {
        lines: 70,
        statements: 70,
        functions: 70,
        branches: 70,
      },
    },
  },
});
