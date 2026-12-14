// Single source of truth for data-cache tags and revalidate windows.
//
// Route segment config (`export const revalidate = N`) must stay a numeric
// literal because Next.js reads it by static analysis; __tests__/lib/cache.test.ts
// keeps those literals in sync with REVALIDATE_SECONDS.
export const CACHE_TAGS = {
  projects: "projects",
  skills: "skills",
  journey: "journey",
  contact: "contact",
  homeContent: "home-content",
} as const;

export const REVALIDATE_SECONDS = {
  projects: 1800,
  skills: 3600,
  journey: 7200,
  contact: 3600,
  homeContent: 1800,
} as const;

export function sharedCacheHeaders(revalidateSeconds: number) {
  return {
    "Cache-Control": `public, max-age=${revalidateSeconds}, s-maxage=${revalidateSeconds}, stale-while-revalidate=${revalidateSeconds}`,
  };
}

// Dynamic (force-dynamic) API routes read the tag-cached loaders, but their
// responses are stored on the CDN by Cache-Control alone: revalidateTag
// expires the data cache, not a CDN copy of a dynamic response. A long
// s-maxage would keep serving content edited in Supabase for up to that
// long, so these routes are held on the CDN and in the browser for a minute
// and refreshed in the background for a few more.
const DYNAMIC_API_CACHE_SECONDS = 60;
const DYNAMIC_API_STALE_SECONDS = 300;

export function dynamicApiCacheHeaders() {
  return {
    "Cache-Control": `public, max-age=${DYNAMIC_API_CACHE_SECONDS}, s-maxage=${DYNAMIC_API_CACHE_SECONDS}, stale-while-revalidate=${DYNAMIC_API_STALE_SECONDS}`,
  };
}
