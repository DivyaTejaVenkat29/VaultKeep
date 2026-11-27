import { defineConfig, devices } from "@playwright/test";
const channel = process.env.PLAYWRIGHT_CHROMIUM ? undefined : "msedge";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 120000,
  expect: { timeout: 45000 },
  use: { baseURL: "http://localhost:3101", trace: "retain-on-failure" },
  webServer: {
    command: "npx tsx scripts/setup.ts && npx next dev -p 3101",
    url: "http://localhost:3101/login",
    reuseExistingServer: false,
    stdout: "pipe",
    env: {
      DATABASE_PATH: `./data/e2e-${Date.now()}.db`,
      NEXTAUTH_URL: "http://localhost:3101",
      DEMO_MODE: "true",
      OPENAI_API_KEY: "",
      GEMINI_API_KEY: "",
      NEXT_DIST_DIR: ".next-e2e",
      INGEST_SECRET: "test-ingest-only",
      CRON_SECRET: "test-cron-only",
    },
    timeout: 120000,
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel },
    },
    {
      name: "mobile",
      use: {
        ...devices["iPhone 13"],
        defaultBrowserType: "chromium",
        channel,
      },
    },
  ],
});
