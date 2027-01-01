import { defineConfig, devices } from "@playwright/test";

const BASE_URL = "http://localhost:8787";

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  projects: [
    {
      name: "phone",
      use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true },
    },
  ],
  // Tests run against the Workers runtime, not `next dev`.
  webServer: { command: "npm run media:load && npm run preview", url: BASE_URL, timeout: 300_000, reuseExistingServer: false },
});
