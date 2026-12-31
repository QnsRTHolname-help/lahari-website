import { defineConfig, devices } from "@playwright/test";

const BASE_URL = "http://localhost:8787";
const ADMIN_URL = "http://localhost:3100";
const phone = { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true };

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  projects: [
    { name: "phone", testIgnore: "admin.spec.ts", use: phone },
    // The admin screens open without a login only in `next dev`.
    { name: "admin", testMatch: "admin.spec.ts", use: { ...phone, baseURL: ADMIN_URL } },
  ],
  webServer: [
    // The website is tested on the Workers runtime, not `next dev`.
    { command: "npm run preview", url: BASE_URL, timeout: 300_000, reuseExistingServer: false },
    { command: "npm run dev -- --port 3100", url: `${ADMIN_URL}/admin`, timeout: 120_000, reuseExistingServer: false },
  ],
});
