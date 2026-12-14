/**
 * @jest-environment node
 */

jest.mock("server-only", () => ({}));

import {
  getPublicRepositories,
  githubApiOrigin,
  liveHomepage,
  repositoryStatsFor,
  resetRepositoryStatsState,
} from "@/lib/projects/repository-stats.server";

const LIST_URL_PREFIX = "https://api.github.com/users/Mouaz7/repos?";

function listEntry(fullName: string, overrides: Record<string, unknown> = {}) {
  return {
    full_name: fullName,
    private: false,
    stargazers_count: 7,
    // The list endpoint mirrors the star count here; it is not the watcher count.
    watchers_count: 7,
    forks_count: 2,
    language: "TypeScript",
    fork: false,
    archived: false,
    updated_at: "2026-10-01T00:00:00Z",
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

describe("repository stats", () => {
  const originalFetch = global.fetch;
  const originalToken = process.env.GITHUB_TOKEN;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    delete process.env.GITHUB_TOKEN;
    resetRepositoryStatsState();
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = originalToken;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("reads the real watcher count from each public repository", async () => {
    process.env.GITHUB_TOKEN = "test-token";
    fetchMock.mockImplementation(async (input: string) => {
      if (input.startsWith(LIST_URL_PREFIX)) {
        return jsonResponse([
          listEntry("Mouaz7/alpha"),
          listEntry("Mouaz7/beta", { pushed_at: "2026-11-02T08:00:00Z", homepage: "https://beta.example.com" }),
          listEntry("Mouaz7/secret", { private: true }),
          listEntry("someone-else/alpha"),
        ]);
      }
      if (input === "https://api.github.com/repos/Mouaz7/alpha") {
        return jsonResponse({ subscribers_count: 3 });
      }
      if (input === "https://api.github.com/repos/Mouaz7/beta") {
        return jsonResponse({ subscribers_count: 1 });
      }
      throw new Error(`Unexpected request ${input}`);
    });

    const repositories = await getPublicRepositories(["mouaz7/alpha", "Mouaz7/beta"]);
    const stats = repositoryStatsFor(["Mouaz7/alpha", "Mouaz7/beta"], repositories);

    expect(stats["Mouaz7/alpha"]).toEqual({
      stars: 7,
      watchers: 3,
      forks: 2,
      language: "TypeScript",
      isFork: false,
      isArchived: false,
      updatedAt: "2026-10-01T00:00:00Z",
    });
    expect(stats["Mouaz7/beta"].watchers).toBe(1);
    expect(stats["Mouaz7/beta"].pushedAt).toBe("2026-11-02T08:00:00Z");
    expect(stats["Mouaz7/beta"].homepage).toBe("https://beta.example.com/");
    // One list request plus one lookup per requested repository owned by the user.
    expect(fetchMock).toHaveBeenCalledTimes(3);
    for (const [url, init] of fetchMock.mock.calls as Array<[string, RequestInit & { next?: unknown }]>) {
      // The list refreshes every 30 minutes, the per-repository watcher counts every 6 hours.
      expect(init.next).toEqual({ revalidate: url.includes("/users/") ? 1800 : 21600 });
      expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
      expect(init.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it("looks up watchers only for the requested repositories", async () => {
    fetchMock.mockImplementation(async (input: string) => {
      if (input.startsWith(LIST_URL_PREFIX)) {
        return jsonResponse([listEntry("Mouaz7/alpha"), listEntry("Mouaz7/beta")]);
      }
      if (input === "https://api.github.com/repos/Mouaz7/alpha") {
        return jsonResponse({ subscribers_count: 4 });
      }
      throw new Error(`Unexpected request ${input}`);
    });

    const stats = repositoryStatsFor(["Mouaz7/alpha"], await getPublicRepositories(["Mouaz7/alpha"]));

    expect(stats["Mouaz7/alpha"].watchers).toBe(4);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("leaves watchers unknown when a repository lookup fails", async () => {
    fetchMock.mockImplementation(async (input: string) => {
      if (input.startsWith(LIST_URL_PREFIX)) {
        return jsonResponse([listEntry("Mouaz7/alpha"), listEntry("Mouaz7/beta")]);
      }
      if (input.endsWith("/alpha")) return jsonResponse({ message: "rate limited" }, 403);
      throw new Error("network down");
    });

    const stats = repositoryStatsFor(
      ["Mouaz7/alpha", "Mouaz7/beta"],
      await getPublicRepositories(["Mouaz7/alpha", "Mouaz7/beta"]),
    );

    expect(stats["Mouaz7/alpha"]).toMatchObject({ stars: 7, watchers: undefined });
    expect(stats["Mouaz7/beta"]).toMatchObject({ stars: 7, watchers: undefined });
    const headers = (fetchMock.mock.calls[0][1] as RequestInit).headers as Record<string, string>;
    expect(headers).not.toHaveProperty("Authorization");
  });

  it("returns no repositories when the list request fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "rate limited" }, 403));

    await expect(getPublicRepositories()).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the list when lookups outlast the shared deadline", async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation((input: string, init: RequestInit) => {
      if (input.startsWith(LIST_URL_PREFIX)) {
        return Promise.resolve(jsonResponse([listEntry("Mouaz7/alpha")]));
      }
      return new Promise((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => {
          reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
        });
      });
    });

    const pending = getPublicRepositories(["Mouaz7/alpha"]);
    await jest.advanceTimersByTimeAsync(5_000);
    const repositories = await pending;

    expect(repositoryStatsFor(["Mouaz7/alpha"], repositories)["Mouaz7/alpha"])
      .toMatchObject({ stars: 7, watchers: undefined });
  });
});

describe("repository stats when GitHub fails", () => {
  const originalFetch = global.fetch;
  let fetchMock: jest.Mock;
  let warn: jest.SpyInstance;
  let now: number;

  function succeed(subscribers = 5) {
    fetchMock.mockImplementation(async (input: string) => (
      input.startsWith(LIST_URL_PREFIX)
        ? jsonResponse([listEntry("Mouaz7/alpha")])
        : jsonResponse({ subscribers_count: subscribers })
    ));
  }

  beforeEach(() => {
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    resetRepositoryStatsState();
    now = Date.parse("2026-12-14T12:00:00Z");
    jest.spyOn(Date, "now").mockImplementation(() => now);
    warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("serves the last successful result, watcher counts included", async () => {
    succeed(5);
    await getPublicRepositories(["Mouaz7/alpha"]);
    fetchMock.mockReset();
    fetchMock.mockRejectedValue(new Error("network down"));

    const repositories = await getPublicRepositories(["Mouaz7/alpha"]);

    expect(repositoryStatsFor(["Mouaz7/alpha"], repositories)["Mouaz7/alpha"])
      .toMatchObject({ stars: 7, watchers: 5 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(warn.mock.calls.at(-1)![0])).toMatchObject({
      event: "github.repository_stats_unavailable",
      kind: "last_successful",
    });
  });

  it("does not call GitHub again until the failure cooldown has passed", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "server error" }, 502));

    await expect(getPublicRepositories(["Mouaz7/alpha"])).resolves.toEqual([]);
    await expect(getPublicRepositories(["Mouaz7/alpha"])).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    now += 60_000;
    succeed();
    const repositories = await getPublicRepositories(["Mouaz7/alpha"]);
    expect(repositories).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("waits for the rate-limit reset GitHub reports", async () => {
    const reset = Math.floor(now / 1000) + 600;
    fetchMock.mockResolvedValue(jsonResponse({ message: "rate limited" }, 403, {
      "x-ratelimit-remaining": "0",
      "x-ratelimit-reset": String(reset),
    }));

    await getPublicRepositories();
    now += 120_000;
    await getPublicRepositories();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    now = reset * 1000;
    succeed();
    await getPublicRepositories();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shares one request between concurrent callers", async () => {
    succeed();

    const [first, second] = await Promise.all([
      getPublicRepositories(["Mouaz7/alpha"]),
      getPublicRepositories(["mouaz7/ALPHA"]),
    ]);

    expect(first).toEqual(second);
    // One list request and one watcher lookup, not two of each.
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps the last known watcher count when only that lookup fails", async () => {
    succeed(9);
    await getPublicRepositories(["Mouaz7/alpha"]);
    fetchMock.mockImplementation(async (input: string) => (
      input.startsWith(LIST_URL_PREFIX)
        ? jsonResponse([listEntry("Mouaz7/alpha", { stargazers_count: 8 })])
        : jsonResponse({ message: "rate limited" }, 403)
    ));

    const repositories = await getPublicRepositories(["Mouaz7/alpha"]);

    expect(repositoryStatsFor(["Mouaz7/alpha"], repositories)["Mouaz7/alpha"])
      .toMatchObject({ stars: 8, watchers: 9 });
  });

  it("does not retry watcher lookups during their cooldown while the list still answers", async () => {
    succeed(9);
    await getPublicRepositories(["Mouaz7/alpha"]);
    const reset = Math.floor(now / 1000) + 600;
    fetchMock.mockImplementation(async (input: string) => (
      input.startsWith(LIST_URL_PREFIX)
        ? jsonResponse([listEntry("Mouaz7/alpha")])
        : jsonResponse({ message: "rate limited" }, 403, {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(reset),
        })
    ));
    const lookups = () => fetchMock.mock.calls.filter(
      ([input]) => !String(input).startsWith(LIST_URL_PREFIX),
    ).length;

    await getPublicRepositories(["Mouaz7/alpha"]);
    expect(lookups()).toBe(2);

    now += 120_000;
    const repositories = await getPublicRepositories(["Mouaz7/alpha"]);
    expect(lookups()).toBe(2);
    expect(repositoryStatsFor(["Mouaz7/alpha"], repositories)["Mouaz7/alpha"])
      .toMatchObject({ watchers: 9 });

    now = reset * 1000;
    succeed(10);
    await getPublicRepositories(["Mouaz7/alpha"]);
    expect(lookups()).toBe(3);
  });

  it("logs a low rate limit once per reset window", async () => {
    const lowLimit = {
      "x-ratelimit-remaining": "3",
      "x-ratelimit-reset": "1765713600",
    };
    fetchMock.mockImplementation(async () => jsonResponse([], 200, lowLimit));

    // The second response repeats the same window, as a cached response would.
    await getPublicRepositories();
    await getPublicRepositories();

    const rateLimitLogs = warn.mock.calls
      .map(([line]) => JSON.parse(line))
      .filter((entry) => entry.event === "github.rate_limit_low");
    expect(rateLimitLogs).toEqual([
      expect.objectContaining({ code: "rate_limit_low", count: 3, provider: "github" }),
    ]);

    fetchMock.mockImplementation(async () => jsonResponse([], 200, {
      "x-ratelimit-remaining": "4000",
      "x-ratelimit-reset": "1765717200",
    }));
    await getPublicRepositories();
    expect(warn.mock.calls.filter(([line]) => line.includes("rate_limit_low"))).toHaveLength(1);
  });
});

describe("githubApiOrigin", () => {
  it("uses GitHub when no override is set", () => {
    expect(githubApiOrigin(undefined)).toBe("https://api.github.com");
    expect(githubApiOrigin("")).toBe("https://api.github.com");
  });

  it("accepts a loopback fixture server and keeps only its origin", () => {
    expect(githubApiOrigin("http://127.0.0.1:4010/")).toBe("http://127.0.0.1:4010");
    expect(githubApiOrigin("http://localhost:4010/path")).toBe("http://localhost:4010");
  });

  it("ignores any origin that is not on the loopback interface", () => {
    expect(githubApiOrigin("https://evil.example")).toBe("https://api.github.com");
    expect(githubApiOrigin("http://127.0.0.1.evil.example")).toBe("https://api.github.com");
    expect(githubApiOrigin("file:///etc/passwd")).toBe("https://api.github.com");
    expect(githubApiOrigin("not a url")).toBe("https://api.github.com");
  });
});

describe("liveHomepage", () => {
  it("keeps an https site", () => {
    expect(liveHomepage(" https://demo.example.com/app ")).toBe("https://demo.example.com/app");
  });

  it.each([
    [null],
    [""],
    ["demo.example.com"],
    ["http://demo.example.com"],
    ["javascript:alert(1)"],
    ["https://user:secret@demo.example.com"],
    ["https://github.com/Mouaz7"],
    ["https://www.github.com/Mouaz7/portfolio"],
    [`https://example.com/${"a".repeat(2100)}`],
  ])("drops %p", (value) => {
    expect(liveHomepage(value)).toBeUndefined();
  });
});
