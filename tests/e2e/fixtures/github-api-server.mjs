// Serves a fixed snapshot of the owner's public GitHub repositories, so the
// projects page shows the same stars, forks, watchers and languages on every
// run. Playwright starts it and points PORTFOLIO_GITHUB_API_URL at it.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const port = Number(process.env.GITHUB_FIXTURE_PORT ?? 4010);
const repositories = JSON.parse(
  readFileSync(new URL("./github-repositories.json", import.meta.url), "utf8"),
);
const byName = new Map(repositories.map((repository) => [repository.full_name.toLowerCase(), repository]));

// The projects page says "Updated 4 days ago", measured from the time of the
// request. The snapshot's dates are moved forward by however long ago this
// reference moment was, so every run prints the same words and the pixel
// references stay valid. The reference keeps each repository at least a day
// away from a unit boundary (a week, a month, a year).
const SNAPSHOT_NOW = Date.parse("2026-12-16T00:00:00Z");
const DATE_FIELDS = ["created_at", "updated_at", "pushed_at"];

function current(repository) {
  const shift = Date.now() - SNAPSHOT_NOW;
  const moved = { ...repository };
  for (const field of DATE_FIELDS) {
    const time = Date.parse(repository[field] ?? "");
    if (Number.isFinite(time)) moved[field] = new Date(time + shift).toISOString().replace(/\.\d{3}Z$/, "Z");
  }
  return moved;
}

function send(response, status, body) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://127.0.0.1");
  if (pathname === "/health") return send(response, 200, { ok: true });
  if (/^\/users\/[^/]+\/repos$/.test(pathname)) return send(response, 200, repositories.map(current));
  const match = /^\/repos\/([^/]+\/[^/]+)$/.exec(pathname);
  const repository = match && byName.get(decodeURIComponent(match[1]).toLowerCase());
  if (repository) return send(response, 200, current(repository));
  return send(response, 404, { message: "Not Found" });
}).listen(port, "127.0.0.1");
