import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/navigation/Footer";
import Header from "@/components/navigation/Header";
import { localizedPath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import NotFoundTerminal from "@/components/not-found/NotFoundTerminal";
import { SITE_ROUTES } from "@/lib/navigation/closest-route";
import { sharedSocialMetadata } from "@/lib/page-metadata";
import ownStyles from "./not-found.module.css";
import styles from "./privacy/privacy.module.css";

// The privacy module's link blue is too light on the light theme; the
// theme's text-safe accent reaches WCAG AA on both. Inline so it beats the
// unlayered module rule.
const ACCENT_TEXT = { color: "var(--navigation-accent)" } as const;

// Next.js answers unmatched URLs with this page and a 404 status, and adds
// <meta name="robots" content="noindex"> itself.
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const dictionary = await getDictionary(locale);
  const social = sharedSocialMetadata(locale);
  return {
    title: dictionary.metadata.notFoundTitle,
    description: dictionary.notFound.body,
    // Without its own Open Graph fields the page inherited the home page's
    // og:title and og:url.
    openGraph: {
      ...social.openGraph,
      title: dictionary.metadata.notFoundTitle,
      description: dictionary.notFound.body,
    },
    twitter: { ...social.twitter, title: dictionary.metadata.notFoundTitle },
  };
}

export default async function NotFound() {
  const locale = await getRequestLocale();
  const dictionary = await getDictionary(locale);
  const copy = dictionary.notFound;
  const pageLabels: Record<string, string> = {
    "/": dictionary.nav.home,
    "/skills": dictionary.nav.skills,
    "/journey": dictionary.nav.journey,
    "/projects": dictionary.nav.projects,
    "/contact": dictionary.nav.contact,
  };

  return (
    <div className={styles.page} data-not-found-page>
      <Header disableRouteTouch />
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <article className={styles.article} aria-labelledby="not-found-title">
          <header className={styles.intro}>
            <p className={styles.eyebrow} style={ACCENT_TEXT}>{copy.eyebrow}</p>
            <h1 id="not-found-title">{copy.title}</h1>
            <p>{copy.body}</p>
            <NotFoundTerminal />
          </header>
          <nav className={ownStyles.pages} aria-labelledby="not-found-pages">
            <h2 id="not-found-pages" className={ownStyles.pagesHeading}>{copy.pages}</h2>
            <ul>
              {SITE_ROUTES.filter((route) => route !== "/privacy").map((route) => (
                <li key={route}>
                  <Link href={localizedPath(route, locale)}>{pageLabels[route]}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <Link className={styles.contactLink} style={ACCENT_TEXT} href={localizedPath("/", locale)}>
            {copy.home}
          </Link>
        </article>
      </main>
      <Footer className={styles.footer} />
    </div>
  );
}
