/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

describe("locale proxy", () => {
  it.each([
    ["a Swedish browser", { "accept-language": "sv-SE,sv;q=0.9" }],
    ["an Arabic browser", { "accept-language": "ar,en;q=0.5" }],
    ["a saved Swedish choice", { cookie: "portfolio-locale=sv" }],
    ["no preference at all", {}],
  ])("always opens the home page in English for %s", (_label, headers) => {
    const response = proxy(new NextRequest("https://portfolio.test/", { headers }));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-request-x-locale")).toBe("en");
  });

  it("keeps the path locale when an internal home rewrite sees an older cookie", () => {
    const request = new NextRequest("https://portfolio.test/", {
      headers: {
        cookie: "portfolio-locale=sv",
        "x-locale": "ar",
      },
    });

    const response = proxy(request);

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-request-x-locale")).toBe("ar");
  });

  it("sets Arabic before rewriting an Arabic URL over a Swedish cookie", () => {
    const request = new NextRequest("https://portfolio.test/ar", {
      headers: { cookie: "portfolio-locale=sv" },
    });

    const response = proxy(request);

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-rewrite")).toBe("https://portfolio.test/");
    expect(response.cookies.get("portfolio-locale")?.value).toBe("ar");
  });

  it.each([
    ["/skills-page?from=old", "/skills?from=old"],
    ["/projects-page", "/projects"],
    ["/contact-page", "/contact"],
    ["/sv/skills-page", "/sv/skills"],
    ["/sv/projects-page?technology=C%2B%2B", "/sv/projects?technology=C%2B%2B"],
    ["/ar/contact-page?from=old", "/ar/contact?from=old"],
    ["/en/skills-page?audit=performance", "/skills?audit=performance"],
  ])("permanently redirects %s to canonical %s", (legacy, canonical) => {
    const response = proxy(new NextRequest(`https://portfolio.test${legacy}`));

    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe(`https://portfolio.test${canonical}`);
    expect(response.headers.get("content-security-policy")).toContain("default-src 'self'");
  });
});
