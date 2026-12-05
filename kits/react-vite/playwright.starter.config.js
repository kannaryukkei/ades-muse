import { defineConfig, devices } from "@playwright/test";

const isCI = Boolean(process.env.CI);
const starterPort = 4179;

export default defineConfig({
  testDir: "./tests",
  testMatch: "starter-nara.spec.js",
  timeout: 30_000,
  expect: { timeout: 6_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["list"], ["html", { outputFolder: "playwright-report/starter", open: "never" }]] : "list",
  outputDir: "test-results/starter-playwright",
  use: {
    baseURL: `http://127.0.0.1:${starterPort}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    // The reference NARA site is served directly by Vite; no React app build is involved.
    command: `npx vite ../../../products/starter/examples/nara-objects/website --host 127.0.0.1 --port ${starterPort} --strictPort`,
    url: `http://127.0.0.1:${starterPort}`,
    // This suite must always start its own NARA server, never reuse a project preview.
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
