import "server-only";

import { safeErrorContext, safeLog } from "@/lib/security/safe-logger.server";
import { GITHUB_OWNER } from "./githubSync";

export const REPOSITORY_STATS_REVALIDATE_SECONDS = 1800;
const MAX_REPOSITORIES = 24;

const GITHUB_TIMEOUT_MS = 5_000;
const GITHUB_API_ORIGIN = "https://api.github.com";
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

/**
 * GitHub's API origin. Browser tests set PORTFOLIO_GITHUB_API_URL to a local
 * fixture server so screenshots never depend on live star or watcher counts.
 * Only loopback addresses are accepted; anything else falls back to GitHub.
 */
export function githubApiOrigin(value = process.env.PORTFOLIO_GITHUB_API_URL): string {
  if (!value) return GITHUB_API_ORIGIN;
  try {
    const url = new URL(value);
    if ((url.protocol === "http:" || url.protocol === "https:") && LOOPBACK_HOSTS.has(url.hostname)) {
      return url.origin;
    }
  } catch {
    // An unparsable value is ignored like any other untrusted origin.
  }
  return GITHUB_API_ORIGIN;
}
const REPOSITORY_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

interface GitHubRepositoryResponse {
  full_name: string;
  private: boolean;
  stargazers_count: number;
  subscribers_count?: number;
  forks_count: number;
  language: string | null;
  fork: boolean;
  archived: boolean;
  updated_at: string;
  /** Last push to any branch; absent in older fixtures. */
  pushed_at?: string | null;
  /** The "Website" field of the repository's About box. */
  homepage?: string | null;
}

export interface RepositoryStats {
  stars: number;
  /** Undefined when GitHub's per-repository lookup failed. */
  watchers?: number;
  forks: number;
  language: string | null;
  isFork: boolean;
  isArchived: boolean;
  updatedAt: string;
  /** Last push, from the same list response. Undefined when GitHub omits it. */
  pushedAt?: string;
  /** A live site for the project (https only), from the repository's About box. */
  homepage?: string;
}

const GITHUB_HOSTS = new Set(["github.com", "www.github.com"]);

/**
 * The repository's website when it is a live site worth a "Live" link: an
 * absolute https URL that is not just GitHub again (a profile or the
 * repository itself). Anything else is dropped.
 */
export function liveHomepage(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const raw = value.trim();
  if (!raw || raw.length > 2048) return undefined;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    if (GITHUB_HOSTS.has(url.hostname.toLowerCase())) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

export function normalizeRepositories(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ownerPrefix = `${GITHUB_OWNER.toLowerCase()}/`;
  const repositories = new Map<string, string>();

  for (const item of value) {
    if (typeof item !== "string") continue;
    const repository = item.trim();
    const key = repository.toLowerCase();
    if (
      REPOSITORY_PATTERN.test(repository)
      && key.startsWith(ownerPrefix)
      && !repositories.has(key)
    ) {
      repositories.set(key, repository);
    }
    if (repositories.size === MAX_REPOSITORIES) break;
  }
  return Array.from(repositories.values());
}

function githubHeaders() {
  const token = process.env.GITHUB_TOKEN;
  return {
    Accept: "application/vnd.github+json",
    "User-Agent": "portfolio-projects-page",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// Watcher counts rarely change and need one request per repository, so they
// are cached far longer than the list: without GITHUB_TOKEN, GitHub allows
// only 60 unauthenticated requests per hour.
const SUBSCRIBERS_REVALIDATE_SECONDS = 6 * 60 * 60;

// Below this many remaining requests in the current window, a warning is
// logged (once per window) so the owner can add or rotate GITHUB_TOKEN.
const RATE_LIMIT_WARNING_THRESHOLD = 10;
// After a failed list request, GitHub is left alone for this long (or until a
// reported rate-limit reset, at most an hour) so the server render and the
// browser's follow-up request do not both hit a failing API.
const FAILURE_COOLDOWN_MS = 60_000;
const MAX_RATE_LIMIT_COOLDOWN_MS = 60 * 60 * 1000;

class GitHubResponseError extends Error {
  constructor(readonly status: number, readonly retryAt: number | undefined) {
    super(`GitHub responded with ${status}`);
    this.name = "GitHubResponseError";
  }
}

/** When GitHub may be asked again after this failure. */
function retryAfterFailure(error: unknown): number {
  const now = Date.now();
  const rateLimitReset = error instanceof GitHubResponseError ? error.retryAt : undefined;
  return rateLimitReset && rateLimitReset > now
    ? Math.min(rateLimitReset, now + MAX_RATE_LIMIT_COOLDOWN_MS)
    : now + FAILURE_COOLDOWN_MS;
}

let lastRateLimitWarningReset: string | null = null;

function rateLimitResetMs(response: Response): number | undefined {
  const reset = Number(response.headers.get("x-ratelimit-reset"));
  return Number.isFinite(reset) && reset > 0 ? reset * 1000 : undefined;
}

function warnWhenRateLimitIsLow(response: Response) {
  const header = response.headers.get("x-ratelimit-remaining");
  if (header === null) return;
  const remaining = Number(header);
  if (!Number.isFinite(remaining) || remaining > RATE_LIMIT_WARNING_THRESHOLD) return;
  // Cached responses repeat the same headers, so warn once per reset window.
  const reset = response.headers.get("x-ratelimit-reset") ?? "";
  if (reset === lastRateLimitWarningReset) return;
  lastRateLimitWarningReset = reset;
  safeLog("warn", "github.rate_limit_low", {
    code: "rate_limit_low",
    count: remaining,
    operation: "repository_stats",
    provider: "github",
  });
}

async function fetchGitHubJson(
  url: string,
  signal: AbortSignal,
  revalidate = REPOSITORY_STATS_REVALIDATE_SECONDS,
): Promise<unknown> {
  const response = await fetch(url, {
    headers: githubHeaders(),
    next: { revalidate },
    signal,
  });
  warnWhenRateLimitIsLow(response);
  if (!response.ok) {
    const rateLimited = response.status === 429
      || (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0");
    throw new GitHubResponseError(
      response.status,
      rateLimited ? rateLimitResetMs(response) : undefined,
    );
  }
  return response.json();
}

/**
 * The repository list endpoint omits `subscribers_count` (its `watchers_count`
 * is the star count), so the real watcher count comes from each repository's
 * own endpoint. A failed lookup leaves the count unknown instead of failing
 * the whole list.
 */
async function subscribersCount(fullName: string, signal: AbortSignal): Promise<number | undefined> {
  // The list is cached by fetch and can keep answering while GitHub refuses
  // these lookups; without a cooldown every render would ask again.
  if (Date.now() < retrySubscribersAt) return knownSubscribers.get(fullName.toLowerCase());
  try {
    const data = await fetchGitHubJson(
      `${githubApiOrigin()}/repos/${fullName}`,
      signal,
      SUBSCRIBERS_REVALIDATE_SECONDS,
    );
    const count = (data as { subscribers_count?: unknown } | null)?.subscribers_count;
    if (typeof count === "number" && Number.isFinite(count)) {
      knownSubscribers.set(fullName.toLowerCase(), count);
      return count;
    }
  } catch (error) {
    // Fall back to the last count GitHub returned for this repository, and
    // leave the per-repository endpoint alone for the same cooldown as the list.
    retrySubscribersAt = Math.max(retrySubscribersAt, retryAfterFailure(error));
  }
  return knownSubscribers.get(fullName.toLowerCase());
}

// The last successful answer, served while GitHub fails. Kept per server
// instance; a cold instance has nothing to fall back on and returns [].
let lastRepositories: GitHubRepositoryResponse[] | null = null;
const knownSubscribers = new Map<string, number>();
let retryGitHubAt = 0;
let retrySubscribersAt = 0;
// Concurrent callers asking for the same repositories share one request.
const inFlight = new Map<string, Promise<GitHubRepositoryResponse[]>>();

/** Clears the in-memory fallback, cooldown and rate-limit state between tests. */
export function resetRepositoryStatsState() {
  lastRepositories = null;
  knownSubscribers.clear();
  retryGitHubAt = 0;
  retrySubscribersAt = 0;
  inFlight.clear();
  lastRateLimitWarningReset = null;
}

function fallbackRepositories(wanted: ReadonlySet<string>): GitHubRepositoryResponse[] {
  return (lastRepositories ?? []).map((repository) => {
    const key = repository.full_name.toLowerCase();
    return {
      ...repository,
      subscribers_count: wanted.has(key) ? knownSubscribers.get(key) : undefined,
    };
  });
}

async function fetchPublicRepositories(
  wanted: ReadonlySet<string>,
): Promise<GitHubRepositoryResponse[]> {
  // One deadline covers the list and the per-repository lookups together.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GITHUB_TIMEOUT_MS);
  try {
    const query = new URLSearchParams({
      per_page: "100",
      sort: "updated",
      type: "owner",
    });
    const data = await fetchGitHubJson(
      `${githubApiOrigin()}/users/${GITHUB_OWNER}/repos?${query}`,
      controller.signal,
    );
    if (!Array.isArray(data)) throw new Error("GitHub returned an unexpected repository list");
    const ownerPrefix = `${GITHUB_OWNER.toLowerCase()}/`;
    const publicRepositories = (data as GitHubRepositoryResponse[]).filter(
      (repository) => !repository.private
        && typeof repository.full_name === "string"
        && REPOSITORY_PATTERN.test(repository.full_name)
        && repository.full_name.toLowerCase().startsWith(ownerPrefix),
    );
    const counts = await Promise.all(publicRepositories.map(
      (repository) => wanted.has(repository.full_name.toLowerCase())
        ? subscribersCount(repository.full_name, controller.signal)
        : undefined,
    ));
    const repositories = publicRepositories.map((repository, index) => ({
      ...repository,
      subscribers_count: counts[index],
    }));
    lastRepositories = repositories;
    retryGitHubAt = 0;
    return repositories;
  } catch (error) {
    retryGitHubAt = retryAfterFailure(error);
    safeLog("warn", "github.repository_stats_unavailable", {
      ...safeErrorContext(error),
      kind: lastRepositories ? "last_successful" : "empty",
      operation: "repository_stats",
      provider: "github",
    });
    return fallbackRepositories(wanted);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * The owner's public repositories. Watcher counts cost one request each, so
 * they are looked up only for `withWatchers` (the repositories being shown).
 * When GitHub fails, the last successful answer is returned (or [] if there is
 * none) and GitHub is not asked again until a short cooldown has passed.
 */
export async function getPublicRepositories(
  withWatchers: readonly string[] = [],
): Promise<GitHubRepositoryResponse[]> {
  const wanted = new Set(withWatchers.map((name) => name.toLowerCase()));
  if (Date.now() < retryGitHubAt) return fallbackRepositories(wanted);

  const key = Array.from(wanted).sort().join(",");
  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = fetchPublicRepositories(wanted).finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, request);
  return request;
}

export function repositoryStatsFor(
  repositories: string[],
  publicRepositories: GitHubRepositoryResponse[],
): Record<string, RepositoryStats> {
  const byName = new Map(
    publicRepositories.map((repository) => [
      repository.full_name.toLowerCase(),
      repository,
    ]),
  );
  return Object.fromEntries(repositories.flatMap((repository) => {
    const data = byName.get(repository.toLowerCase());
    if (!data) return [];
    const homepage = liveHomepage(data.homepage);
    return [[repository, {
      stars: data.stargazers_count,
      watchers: data.subscribers_count,
      forks: data.forks_count,
      language: data.language,
      isFork: data.fork,
      isArchived: data.archived,
      updatedAt: data.updated_at,
      ...(typeof data.pushed_at === "string" ? { pushedAt: data.pushed_at } : {}),
      ...(homepage ? { homepage } : {}),
    } satisfies RepositoryStats] as const];
  }));
}
