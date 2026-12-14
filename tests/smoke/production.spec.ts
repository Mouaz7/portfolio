import { expect, test } from "@playwright/test";

const routes = ["/", "/skills", "/journey", "/projects", "/contact"] as const;

// Deployment-specific Vercel URLs sit behind Deployment Protection. With the
// "Protection Bypass for Automation" secret, one request sets a bypass cookie
// for this host only, so the secret is never sent to any other origin.
test.beforeEach(async ({ page }) => {
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  if (!bypass) return;
  const response = await page.request.get("/api/health", {
    headers: {
      "x-vercel-protection-bypass": bypass,
      "x-vercel-set-bypass-cookie": "true",
    },
  });
  expect(response.status(), "protection bypass").toBeLessThan(400);
});

for (const route of routes) {
  test(`${route} loads and shows the main content`, async ({ page, baseURL }) => {
    const response = await page.goto(route);
    expect(response?.status() ?? 0, `${route} status`).toBeLessThan(400);
    // A login or error redirect would also answer below 400.
    expect(new URL(page.url()).origin).toBe(new URL(baseURL ?? "").origin);
    await expect(page.locator("#main-content").first()).toBeVisible();
  });
}
