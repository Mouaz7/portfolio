import { NextRequest, NextResponse } from "next/server";
import {
  defaultLocale,
  isLocale,
  localizedPath,
  stripLocaleFromPathname,
} from "@/lib/i18n/config";
import {
  buildContentSecurityPolicy,
  publicSupabaseOrigin,
} from "@/lib/security/csp.cjs";

const LEGACY_PUBLIC_ROUTES = new Map([
  ["/skills-page", "/skills"],
  ["/projects-page", "/projects"],
  ["/contact-page", "/contact"],
]);

export function proxy(request: NextRequest) {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const isDevelopment = process.env.NODE_ENV === "development";
  const contentSecurityPolicy = buildContentSecurityPolicy({
    scriptSrc: `'self' 'nonce-${nonce}' 'strict-dynamic'`,
    isDevelopment,
    supabaseOrigin: publicSupabaseOrigin(process.env),
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", contentSecurityPolicy);

  const pathname = request.nextUrl.pathname;
  const firstSegment = pathname.split("/").filter(Boolean)[0];
  const pathLocale = isLocale(firstSegment) ? firstSegment : null;
  // A rewrite of /sv/... or /ar/... runs the proxy again on the unprefixed
  // path, so the language set on the first pass arrives here as x-locale and
  // must be kept. A visitor who sends the header themselves only changes
  // their own page: HTML is private and no-store, so no cache can be poisoned.
  const inheritedLocale = request.headers.get("x-locale");

  const unprefixedPathname = stripLocaleFromPathname(pathname);
  const canonicalPathname = LEGACY_PUBLIC_ROUTES.get(unprefixedPathname);
  if (canonicalPathname) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = localizedPath(
      canonicalPathname,
      pathLocale ?? defaultLocale,
    );
    const redirect = NextResponse.redirect(redirectUrl, 308);
    redirect.headers.set("Content-Security-Policy", contentSecurityPolicy);
    return redirect;
  }

  // English remains canonical without a prefix, so /en/... never creates
  // duplicate indexable URLs.
  if (pathLocale === defaultLocale) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = stripLocaleFromPathname(pathname);
    const redirect = NextResponse.redirect(redirectUrl, 308);
    redirect.headers.set("Content-Security-Policy", contentSecurityPolicy);
    return redirect;
  }

  // Every unprefixed URL, the home page included, is the English version.
  // Visitors pick another language themselves with the language switcher;
  // neither the browser language nor a saved cookie redirects them.
  const locale = pathLocale ?? (isLocale(inheritedLocale) ? inheritedLocale : defaultLocale);
  requestHeaders.set("x-locale", locale);

  const response = pathLocale
    ? NextResponse.rewrite(
      new URL(`${stripLocaleFromPathname(pathname)}${request.nextUrl.search}`, request.url),
      { request: { headers: requestHeaders } },
    )
    : NextResponse.next({ request: { headers: requestHeaders } });

  response.headers.set("Content-Security-Policy", contentSecurityPolicy);
  return response;
}

export const config = {
  matcher: [
    {
      // Static files skip the proxy: they need no nonce or locale, and
      // next.config.js gives the asset folders their own fixed policy. File
      // names are anchored, so lookalike HTML paths such as /apix or
      // /robots.txt2 still get the proxy's CSP.
      source: "/((?!api(?:/|$)|_next/static/|_next/image$|brand/|contact/|home/|journey/|project-icons/|skill-icons/|legacy\\.css$|favicon\\.ico$|icon\\.svg$|apple-icon\\.png$|manifest\\.webmanifest$|robots\\.txt$|sitemap\\.xml$).*)",
    },
  ],
};
