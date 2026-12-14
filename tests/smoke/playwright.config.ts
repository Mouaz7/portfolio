import { defineConfig } from "@playwright/test";

// Smoke test of a live deployment, run by .github/workflows/post-deploy.yml.
// It never starts a local server and is not part of `npm run test:e2e`.
// Locally: npx playwright test -c tests/smoke/playwright.config.ts
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "https://mouazdev.vercel.app";

export default defineConfig({
  testDir: ".",
  testMatch: ["production.spec.ts"],
  outputDir: "../../test-results/smoke",
  fullyParallel: true,
  // A fresh deployment can answer slowly at first.
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
});
