"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/i18n/I18nProvider";
import { localizedPath, stripLocaleFromPathname } from "@/lib/i18n/config";
import { closestRoute, type SiteRoute } from "@/lib/navigation/closest-route";
import styles from "@/app/not-found.module.css";

/** The git error for the missing path, and the page it most likely meant. */
export default function NotFoundTerminal() {
  const { locale, dictionary } = useI18n();
  const copy = dictionary.notFound;
  const path = stripLocaleFromPathname(usePathname() ?? "/");
  // Very long or odd paths are cut so the line stays readable.
  const shown = path.length > 60 ? `${path.slice(0, 57)}...` : path;
  const suggestion = closestRoute(path);
  const routeLabels: Record<SiteRoute, string> = {
    "/": dictionary.nav.home,
    "/skills": dictionary.nav.skills,
    "/journey": dictionary.nav.journey,
    "/projects": dictionary.nav.projects,
    "/contact": dictionary.nav.contact,
    "/privacy": dictionary.footer.privacy,
  };
  const [before, after = ""] = copy.didYouMean.split("{page}");

  return (
    <div className={styles.terminal}>
      <pre dir="ltr" className={styles.command}>
        <span className={styles.prompt}>$</span> git checkout {shown}
        {"\n"}
        <span className={styles.fatal}>fatal:</span> path &apos;{shown}&apos; did not match any files
      </pre>
      {suggestion && (
        <p className={styles.suggestion}>
          {before}
          <Link href={localizedPath(suggestion, locale)}>{routeLabels[suggestion]}</Link>
          {after}
        </p>
      )}
    </div>
  );
}
