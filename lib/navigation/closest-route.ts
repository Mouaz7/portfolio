/** Site routes a mistyped path can be matched against. */
export const SITE_ROUTES = ["/", "/skills", "/journey", "/projects", "/contact", "/privacy"] as const;

export type SiteRoute = (typeof SITE_ROUTES)[number];

function editDistance(a: string, b: string): number {
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = previous[0];
    previous[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = previous[j];
      previous[j] = Math.min(
        previous[j] + 1,
        previous[j - 1] + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diagonal = above;
    }
  }
  return previous[b.length];
}

/**
 * The route a mistyped path most likely meant, or null when nothing is close.
 * Compares the first path segment, so "/projcts/x" and "/Skils" still match.
 */
export function closestRoute(pathname: string): SiteRoute | null {
  const segment = pathname.toLowerCase().split("/").find(Boolean) ?? "";
  if (!segment || segment.length > 40) return null;
  let best: SiteRoute | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const route of SITE_ROUTES) {
    if (route === "/") continue;
    const distance = editDistance(segment, route.slice(1));
    if (distance < bestDistance) {
      best = route;
      bestDistance = distance;
    }
  }
  // Allow about one typo per three letters.
  return best && bestDistance <= Math.max(1, Math.floor(best.length / 3)) ? best : null;
}
