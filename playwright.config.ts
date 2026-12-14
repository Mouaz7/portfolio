import { defineConfig } from "@playwright/test";

const port = process.env.PLAYWRIGHT_PORT ?? "3000";
const externalBaseURL = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = externalBaseURL ?? `http://127.0.0.1:${port}`;
const githubFixturePort = process.env.GITHUB_FIXTURE_PORT ?? "4010";
const githubFixtureURL = `http://127.0.0.1:${githubFixturePort}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  // One retry absorbs a rare infrastructure hiccup; a test that needs more
  // than that is flaky and must be fixed, not retried into a pass.
  retries: process.env.CI ? 1 : 0,
  // Hosted runners have four cores; two workers leave room for the server.
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["html", { open: "never" }], ["github"]] : "list",
  // Without --project every project runs, so a local `npm run test:e2e`
  // still covers everything. CI runs each project in its own job.
  projects: [
    {
      name: "chromium",
      testIgnore: ["accessibility.spec.ts", "weak-device.spec.ts"],
      use: { browserName: "chromium" },
    },
    // Axe checks plus the screenshots that the pixel lock compares.
    { name: "visual", testMatch: ["accessibility.spec.ts"], use: { browserName: "chromium" } },
    // CPU-throttled timing measurements. They run alone, next to Lighthouse
    // and the motion gate, so a busy shard cannot skew them.
    { name: "performance", testMatch: ["weak-device.spec.ts"], use: { browserName: "chromium" } },
    { name: "firefox", testMatch: ["browser-compatibility.spec.ts", "skills-first-paint.spec.ts", "legacy-mode.spec.ts"], use: { browserName: "firefox" } },
    { name: "webkit", testMatch: ["browser-compatibility.spec.ts", "skills-first-paint.spec.ts", "legacy-mode.spec.ts"], use: { browserName: "webkit" } },
  ],
  use: {
    baseURL,
    browserName: "chromium",
    trace: "retain-on-failure",
  },
  // The site reads GitHub statistics from a fixed local snapshot, so live
  // star and watcher counts can never change a screenshot.
  webServer: externalBaseURL ? undefined : [
    {
      command: "node tests/e2e/fixtures/github-api-server.mjs",
      env: { GITHUB_FIXTURE_PORT: githubFixturePort },
      reuseExistingServer: !process.env.CI,
      url: `${githubFixtureURL}/health`,
    },
    {
      command: `npm start -- -H 127.0.0.1 -p ${port}`,
      // A fixed clock keeps the relative "Updated" times in the snapshot stable.
      env: { PORTFOLIO_GITHUB_API_URL: githubFixtureURL, PORTFOLIO_FIXED_NOW: "2026-12-16T00:00:00Z" },
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      url: baseURL,
    },
  ],
});
