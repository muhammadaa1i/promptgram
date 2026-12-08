import { defineConfig, devices } from "@playwright/test";

// e2e runs against a stack that is already up: the prod images from
// deploy/compose.e2e.yaml (`make e2e`, CI image job) or a local
// `npm run preview` with the API on :8000. No webServer is started here.
const baseURL = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
const inCi = Boolean(process.env["CI"]);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: inCi,
  retries: 0,
  workers: inCi ? 2 : 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: inCi ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
