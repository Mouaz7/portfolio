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

function send(response, status, body) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://127.0.0.1");
  if (pathname === "/health") return send(response, 200, { ok: true });
  if (/^\/users\/[^/]+\/repos$/.test(pathname)) return send(response, 200, repositories);
  const match = /^\/repos\/([^/]+\/[^/]+)$/.exec(pathname);
  const repository = match && byName.get(decodeURIComponent(match[1]).toLowerCase());
  if (repository) return send(response, 200, repository);
  return send(response, 404, { message: "Not Found" });
}).listen(port, "127.0.0.1");
