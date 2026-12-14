/**
 * @jest-environment node
 */

import { POST } from "@/app/api/github/repo-stats/route";
import { resetRepositoryStatsState } from "@/lib/projects/repository-stats.server";

describe("/api/github/repo-stats", () => {
  const originalGitHubToken = process.env.GITHUB_TOKEN;

  beforeEach(() => {
    jest.restoreAllMocks();
    delete process.env.GITHUB_TOKEN;
    resetRepositoryStatsState();
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterAll(() => {
    if (originalGitHubToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalGitHubToken;
    }
  });

  it("rejects malformed request bodies without calling GitHub", async () => {
    const githubFetch = jest.spyOn(global, "fetch");
    const request = new Request("http://localhost/api/github/repo-stats", {
      method: "POST",
      body: "{",
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "invalid body",
      code: "invalid_json",
    });
    expect(githubFetch).not.toHaveBeenCalled();
  });

  it("rejects unsupported media types and oversized bodies before calling GitHub", async () => {
    const githubFetch = jest.spyOn(global, "fetch");
    const unsupported = await POST(new Request("http://localhost/api/github/repo-stats", {
      method: "POST",
      headers: { "Content-Type": "text/html" },
      body: "{}",
    }));
    const oversized = await POST(new Request("http://localhost/api/github/repo-stats", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": "9000",
      },
      body: "{}",
    }));

    expect(unsupported.status).toBe(415);
    expect(oversized.status).toBe(413);
    expect(githubFetch).not.toHaveBeenCalled();
  });

  it("returns empty statistics without calling GitHub when no repositories are requested", async () => {
    const githubFetch = jest.spyOn(global, "fetch");
    const request = new Request("http://localhost/api/github/repo-stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repositories: [] }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ stats: {} });
    expect(githubFetch).not.toHaveBeenCalled();
  });

  it("maps only requested repositories from the owner's public repository list", async () => {
    const repositoryList = [
      {
        full_name: "Mouaz7/portfolio",
        private: false,
        stargazers_count: 29,
        // The list endpoint omits subscribers_count; watchers_count mirrors stars.
        watchers_count: 29,
        forks_count: 2,
        language: "TypeScript",
        fork: false,
        archived: false,
        updated_at: "2026-06-20T00:00:00Z",
      },
      {
        full_name: "Mouaz7/private-project",
        private: true,
        stargazers_count: 1,
        forks_count: 0,
        language: null,
        fork: false,
        archived: false,
        updated_at: "2026-06-19T00:00:00Z",
      },
    ];
    const githubFetch = jest.spyOn(global, "fetch").mockImplementation(async (input) => {
      if (String(input) === "https://api.github.com/repos/Mouaz7/portfolio") {
        return new Response(JSON.stringify({ subscribers_count: 4 }), { status: 200 });
      }
      return new Response(JSON.stringify(repositoryList), { status: 200 });
    });
    const request = new Request("http://localhost/api/github/repo-stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        repositories: [
          "Mouaz7/portfolio",
          "mouaz7/PORTFOLIO-",
          "Mouaz7/private-project",
          "Mouaz7/unknown-project",
          "someone-else/repository",
          "not a repository",
        ],
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=1800, s-maxage=1800, stale-while-revalidate=1800",
    );
    await expect(response.json()).resolves.toEqual({
      stats: {
        "Mouaz7/portfolio": {
          stars: 29,
          watchers: 4,
          forks: 2,
          language: "TypeScript",
          isFork: false,
          isArchived: false,
          updatedAt: "2026-06-20T00:00:00Z",
        },
      },
    });
    // The list, then one lookup for the only public repository (never the private one).
    expect(githubFetch).toHaveBeenCalledTimes(2);
    expect(githubFetch).toHaveBeenCalledWith(
      "https://api.github.com/repos/Mouaz7/portfolio",
      // Watcher counts are cached for 6 hours to stay within GitHub's limit.
      expect.objectContaining({ next: { revalidate: 21600 } }),
    );
    expect(githubFetch).toHaveBeenCalledWith(
      "https://api.github.com/users/Mouaz7/repos?per_page=100&sort=updated&type=owner",
      expect.objectContaining({
        headers: expect.objectContaining({
          Accept: "application/vnd.github+json",
          "User-Agent": "portfolio-projects-page",
        }),
        next: { revalidate: 1800 },
      }),
    );
  });

  it("omits repositories when GitHub is unavailable", async () => {
    jest.spyOn(global, "fetch").mockRejectedValue(new Error("network unavailable"));
    const request = new Request("http://localhost/api/github/repo-stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repositories: ["Mouaz7/portfolio"] }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ stats: {} });
  });

  it("omits repositories when GitHub returns a non-success response", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue(new Response(null, { status: 403 }));
    const request = new Request("http://localhost/api/github/repo-stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repositories: ["Mouaz7/portfolio"] }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ stats: {} });
  });

  it("uses a server token only for the owner's public repository listing", async () => {
    process.env.GITHUB_TOKEN = "server-token";
    const githubFetch = jest
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response(JSON.stringify([]), { status: 200 }));
    const request = new Request("http://localhost/api/github/repo-stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repositories: ["Mouaz7/portfolio"] }),
    });

    await POST(request);

    expect(githubFetch).toHaveBeenCalledWith(
      "https://api.github.com/users/Mouaz7/repos?per_page=100&sort=updated&type=owner",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer server-token" }),
      }),
    );
  });
  describe("origin check", () => {
    function statsRequest(headers: Record<string, string>) {
      return new Request("https://mouazdev.vercel.app/api/github/repo-stats", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ repositories: ["Mouaz7/portfolio"] }),
      });
    }

    it.each([
      ["another site", "https://evil.example"],
      ["a look-alike subdomain", "https://mouazdev.vercel.app.evil.example"],
      ["another port", "https://mouazdev.vercel.app:8443"],
      ["a sandboxed frame", "null"],
      ["a malformed origin", "not an origin"],
    ])("rejects a request from %s with 403 before calling GitHub", async (_label, origin) => {
      const githubFetch = jest.spyOn(global, "fetch");

      const response = await POST(statsRequest({ Origin: origin }));

      expect(response.status).toBe(403);
      await expect(response.json()).resolves.toEqual({ error: "forbidden" });
      expect(githubFetch).not.toHaveBeenCalled();
    });

    it.each([
      ["the same origin", { Origin: "https://mouazdev.vercel.app" }],
      ["the same host behind an http proxy", { Origin: "http://MOUAZDEV.vercel.app" }],
      ["no Origin header (server tools)", {}],
    ])("accepts a request from %s", async (_label, headers) => {
      jest.spyOn(global, "fetch").mockResolvedValue(new Response("[]", { status: 200 }));

      const response = await POST(statsRequest(headers));

      expect(response.status).toBe(200);
    });
  });

  it("serves the last successful stats when GitHub fails afterwards", async () => {
    const githubFetch = jest.spyOn(global, "fetch").mockImplementation(async (input) => (
      String(input).includes("/users/")
        ? new Response(JSON.stringify([{
          full_name: "Mouaz7/portfolio",
          private: false,
          stargazers_count: 3,
          forks_count: 1,
          language: "TypeScript",
          fork: false,
          archived: false,
          updated_at: "2026-12-01T00:00:00Z",
        }]), { status: 200 })
        : new Response(JSON.stringify({ subscribers_count: 2 }), { status: 200 })
    ));
    const request = () => new Request("http://localhost/api/github/repo-stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repositories: ["Mouaz7/portfolio"] }),
    });

    const fresh = await (await POST(request())).json();
    githubFetch.mockReset();
    githubFetch.mockRejectedValue(new Error("network down"));
    const fallback = await (await POST(request())).json();

    expect(fallback).toEqual(fresh);
    expect(fallback.stats["Mouaz7/portfolio"]).toMatchObject({ stars: 3, watchers: 2 });
  });
});
