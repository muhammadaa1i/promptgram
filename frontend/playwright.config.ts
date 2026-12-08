import { defineConfig, devices } from "@playwright/test";

// e2e runs against a stack that is already up: the prod images from
// deploy/compose.e2e.yaml (`make e2e`, CI image job) or a local
// `npm run preview` with the API on :8000. No webServer is started here.
const baseURL = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
const inCi = Boolean(process.env["CI"]);

// The tests register members and make posts that stay behind, so they
// must never hit a real deploy by mistake.
const LOCAL_HOSTS: ReadonlySet<string> = new Set(["localhost", "127.0.0.1"]);

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

const host = hostOf(baseURL);
if (
  process.env["E2E_ALLOW_REMOTE"] !== "1" &&
  (host === null || !LOCAL_HOSTS.has(host))
) {
  throw new Error(
    `E2E_BASE_URL is "${baseURL}", which is not localhost or 127.0.0.1. ` +
      "The e2e tests create members and posts that stay behind, so they " +
      "refuse to run against another host. Set E2E_ALLOW_REMOTE=1 only " +
      "if you are sure it is a throwaway stack.",
  );
}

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
