import { defineConfig, devices } from "@playwright/test";

const isCI = Boolean(process.env.CI);
const kitPort = 4178;

export default defineConfig({
  testDir: "./tests",
  testMatch: "experience.spec.ts",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]] : "list",
  outputDir: "test-results/playwright",
  use: {
    baseURL: `http://127.0.0.1:${kitPort}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
      },
    },
  ],
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${kitPort} --strictPort`,
    url: `http://127.0.0.1:${kitPort}`,
    // Never attach to an unrelated app that happens to occupy a shared preview port.
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
