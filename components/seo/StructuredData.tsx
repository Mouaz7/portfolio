import { localizedPath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { LOCALIZED_SITE_NAME } from "@/lib/page-metadata";
import { GITHUB_OWNER } from "@/lib/projects/githubSync";
import { getSiteUrl } from "@/lib/site-url";

type StructuredDataProps = {
  locale: Locale;
  dictionary: Dictionary;
  nonce?: string;
};

// Mirrors the public profile links in the contact_social seed rows.
const LINKEDIN_URL = "https://www.linkedin.com/in/mouaz-naji-9307531b6";

// A short, stable subset of the skills listed in the skill seed rows.
const KNOWS_ABOUT = [
  "Software engineering",
  "Full-stack web development",
  "TypeScript",
  "JavaScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "Java",
  "C++",
  "Kotlin",
  "Flutter",
  "PostgreSQL",
  "Docker",
  "CI/CD",
  "Linux",
] as const;

// The home page portrait: a real photo of the person, not the social banner.
const PORTRAIT_PATH = "/home/portfolio-cutout-1600.webp";

function buildStructuredData(locale: Locale, dictionary: Dictionary) {
  const siteUrl = getSiteUrl();
  const personId = `${siteUrl}/#person`;
  const websiteId = `${siteUrl}/#website`;
  const homeUrl = new URL(localizedPath("/", locale), siteUrl).toString();

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: LOCALIZED_SITE_NAME[locale],
        url: homeUrl,
        description: dictionary.metadata.siteDescription,
        inLanguage: locale,
        publisher: { "@id": personId },
      },
      {
        // The site is one person's profile, which search engines can show
        // as a profile result when the page says so.
        "@type": "ProfilePage",
        "@id": `${homeUrl}#profile`,
        url: homeUrl,
        name: dictionary.metadata.siteTitle,
        inLanguage: locale,
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": personId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: "Mouaz Naji",
        url: `${siteUrl}/`,
        jobTitle: dictionary.metadata.jobTitle,
        description: dictionary.metadata.siteDescription,
        image: new URL(PORTRAIT_PATH, siteUrl).toString(),
        sameAs: [`https://github.com/${GITHUB_OWNER}`, LINKEDIN_URL],
        knowsAbout: KNOWS_ABOUT,
        alumniOf: {
          "@type": "CollegeOrUniversity",
          name: "Blekinge Institute of Technology",
          url: "https://www.bth.se",
        },
        address: {
          "@type": "PostalAddress",
          addressCountry: "SE",
        },
      },
    ],
  };
}

/** Schema.org JSON-LD for search engines. Not executable, but carries the CSP nonce anyway. */
export default function StructuredData({ locale, dictionary, nonce }: StructuredDataProps) {
  const json = JSON.stringify(buildStructuredData(locale, dictionary)).replace(/</g, "\\u003c");

  return (
    <script
      type="application/ld+json"
      nonce={nonce}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
