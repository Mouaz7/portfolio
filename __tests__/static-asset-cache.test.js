/* eslint-disable @typescript-eslint/no-require-imports */
const { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } = require("next/constants");
const nextConfig = require("../next.config");

const assetSources = [
  "/brand/:path*",
  "/contact/:path*",
  "/home/:path*",
  "/journey/:path*",
  "/project-icons/:path*",
  "/skill-icons/:path*",
];

test("production caches public images for a day, revalidates them in the background, and does not cache API responses", async () => {
  const rules = await nextConfig(PHASE_PRODUCTION_BUILD).headers();
  for (const source of assetSources) {
    const rule = rules.find((candidate) => candidate.source === source);
    expect(rule?.headers).toContainEqual({
      key: "Cache-Control",
      value: "public, max-age=86400, stale-while-revalidate=604800",
    });
  }
  expect(rules.find((rule) => rule.source === "/:path*").headers)
    .not.toEqual(expect.arrayContaining([expect.objectContaining({ key: "Cache-Control" })]));
});

test("development keeps image responses immediately refreshable", async () => {
  const rules = await nextConfig(PHASE_DEVELOPMENT_SERVER).headers();
  for (const source of assetSources) {
    const rule = rules.find((candidate) => candidate.source === source);
    expect(rule?.headers).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ key: "Cache-Control" })]),
    );
  }
});

test.each([PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD])(
  "asset folders skipped by the proxy keep a locked-down policy in %s",
  async (phase) => {
    const rules = await nextConfig(phase).headers();
    for (const source of assetSources) {
      const policy = rules
        .find((candidate) => candidate.source === source)
        ?.headers.find((header) => header.key === "Content-Security-Policy")?.value;
      expect(policy).toContain("default-src 'none'");
      expect(policy).toContain("sandbox");
    }
  },
);

test("optimized images stay WebP so the portrait keeps its sharpness", () => {
  const config = nextConfig(PHASE_PRODUCTION_BUILD);
  expect(config.images.formats).toBeUndefined();
  expect(config.images.minimumCacheTTL).toBe(86400);
});
