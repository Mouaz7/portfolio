/**
 * Browsers send Sec-Fetch-Site with every fetch. A value other than
 * "same-origin" means another site made the request. Clients that send no
 * header (old browsers, server tools) are left to the other protections.
 */
export function isCrossSiteRequest(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return site !== null && site !== "same-origin";
}

/**
 * Browsers send Origin with every POST. A request whose Origin names another
 * host (or the opaque "null" origin of sandboxed frames and files) came from
 * another site. Only the host is compared, because a proxy in front of the app
 * may forward an https request as http. A request without Origin (server
 * tools, curl) is not a browser acting for another site and is allowed.
 */
export function isCrossOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin === null) return false;

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return true;
  }
  if (!originHost) return true;

  const requestHosts = [new URL(request.url).host, request.headers.get("host")]
    .filter((host): host is string => Boolean(host))
    .map((host) => host.toLowerCase());
  return !requestHosts.includes(originHost);
}
