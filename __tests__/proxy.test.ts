/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";
import { config, proxy } from "@/proxy";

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

  it("keeps the language from the first pass when a rewrite runs the proxy again", () => {
    // /ar/journey is rewritten to /journey with x-locale=ar, and the proxy
    // then runs on /journey. Dropping the header there rendered every Swedish
    // and Arabic page in English.
    const first = proxy(new NextRequest("https://portfolio.test/ar/journey"));
    expect(first.headers.get("x-middleware-request-x-locale")).toBe("ar");

    const second = proxy(new NextRequest("https://portfolio.test/journey", {
      headers: { "x-locale": "ar" },
    }));
    expect(second.headers.get("x-middleware-request-x-locale")).toBe("ar");
  });

  it("falls back to English for an x-locale value that is not a locale", () => {
    const response = proxy(new NextRequest("https://portfolio.test/", {
      headers: { "x-locale": "xx" },
    }));

    expect(response.headers.get("x-middleware-request-x-locale")).toBe("en");
  });

  it("sets Arabic before rewriting an Arabic URL over a Swedish cookie", () => {
    const request = new NextRequest("https://portfolio.test/ar", {
      headers: { cookie: "portfolio-locale=sv" },
    });

    const response = proxy(request);

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-rewrite")).toBe("https://portfolio.test/");
    // The language lives in the URL only; no cookie is written.
    expect(response.cookies.get("portfolio-locale")).toBeUndefined();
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

describe("proxy matcher", () => {
  // path-to-regexp passes the parenthesised group through as a regular expression.
  const matcher = new RegExp(`^${config.matcher[0].source}$`);

  it.each([
    "/",
    "/contact",
    "/journey",
    "/home-anything",
    "/sv/contact",
    "/ar/journey",
    "/skills",
    // Lookalikes of excluded names are HTML 404s and need the CSP too.
    "/apix",
    "/robots.txt2",
    "/favicon.icoX",
    "/sitemap.xml.bak",
    "/legacy.cssX",
  ])("runs for the page %s", (pathname) => {
    expect(matcher.test(pathname)).toBe(true);
  });

  it.each([
    "/skill-icons/devops-linux.svg",
    "/project-icons/category-systems.svg",
    "/journey/bth-logo.webp",
    "/contact/check.svg",
    "/home/portfolio-cutout-1600.webp",
    "/brand/icon-192.png",
    "/legacy.css",
    "/icon.svg",
    "/api/github/repo-stats",
    "/api",
    "/favicon.ico",
    "/robots.txt",
    "/sitemap.xml",
    "/manifest.webmanifest",
    "/_next/static/chunks/main.js",
    "/_next/image",
  ])("skips the static file or API route %s", (pathname) => {
    expect(matcher.test(pathname)).toBe(false);
  });
});
