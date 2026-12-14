import { isLocale, locales } from "@/lib/i18n/config";
import { renderRepoCard } from "@/lib/og/repo-card";
import { SHARE_COPY, SHARE_PAGES, type SharePage } from "@/lib/og/share-copy";

// Every page and language is drawn once at build time; nothing else exists.
export const dynamicParams = false;

export function generateStaticParams() {
  return SHARE_PAGES.flatMap((page) => locales.map((locale) => ({ page, locale })));
}

function isSharePage(value: string): value is SharePage {
  return (SHARE_PAGES as readonly string[]).includes(value);
}

/** The share card of one page in one language, e.g. /og/skills/sv. */
// Typed by hand: the RouteContext helper only exists after `next build` has
// generated route types, and the typecheck runs before the build in CI.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ page: string; locale: string }> },
) {
  const { page, locale } = await params;
  if (!isSharePage(page) || !isLocale(locale)) return new Response(null, { status: 404 });
  const copy = SHARE_COPY[page][locale];
  return renderRepoCard({ repo: page, title: copy.title, description: copy.description, locale });
}
