import { defineConfig, devices } from "@playwright/test";

const BASE_URL = "http://localhost:8787";

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  workers: 1, // The tests share one database, and some of them edit it.
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  projects: [
    {
      name: "phone",
      use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: [
    { command: "node site/tests/e2e/access-server.mjs", url: "http://127.0.0.1:8799", cwd: "..", reuseExistingServer: false },
    // Tests run against the Workers runtime, not `next dev`.
    {
      command: "npm run media:load && npm run preview -- --var ACCESS_TEAM_DOMAIN:http://127.0.0.1:8799 --var ACCESS_AUD:test-audience",
      url: BASE_URL,
      cwd: "..",
      timeout: 300_000,
      reuseExistingServer: false,
    },
  ],
});
