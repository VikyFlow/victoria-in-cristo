import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  timeout: 30000,
  expect: { timeout: 10000 },
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure" },
  projects: [
    {
      name: "desktop",
      testMatch: "public.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      name: "iphone",
      testMatch: "public.spec.ts",
      use: { ...devices["iPhone 13"], defaultBrowserType: "webkit" },
    },
    {
      name: "tablet",
      testMatch: "public.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 768, height: 1024 },
      },
    },
    {
      name: "cms-iphone",
      testMatch: "cms.spec.ts",
      use: { ...devices["iPhone 13"], defaultBrowserType: "webkit" },
    },
  ],
  webServer: [
    {
      command:
        "VITE_SUPABASE_PUBLISHABLE_KEY= VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= BUILD_DIR=dist-test PORT=4173 node server.mjs",
      url: "http://localhost:4173",
      reuseExistingServer: false,
      timeout: 30000,
    },
    {
      command: "node tests/support/supabase-fixture.mjs",
      url: "http://127.0.0.1:55321/health",
      reuseExistingServer: false,
    },
    {
      command:
        "VITE_SUPABASE_PUBLISHABLE_KEY=fixture-public-key VITE_SUPABASE_URL=http://127.0.0.1:55321 VITE_SUPABASE_ANON_KEY=fixture-public-key BUILD_DIR=dist-cms-test PORT=4174 node server.mjs",
      url: "http://localhost:4174",
      reuseExistingServer: false,
      timeout: 30000,
    },
  ],
});
