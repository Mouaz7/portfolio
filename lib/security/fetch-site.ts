/**
 * Browsers send Sec-Fetch-Site with every fetch. A value other than
 * "same-origin" means another site made the request. Clients that send no
 * header (old browsers, server tools) are left to the other protections.
 */
export function isCrossSiteRequest(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return site !== null && site !== "same-origin";
}
