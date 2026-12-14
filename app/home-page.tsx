"use client";

import type { NextPage } from "next";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import {
  BrainDuotoneIcon,
  CloudArrowUpDuotoneIcon,
  DatabaseDuotoneIcon,
  ShieldCheckDuotoneIcon,
  TestTubeDuotoneIcon,
  type IconComponent,
} from "@/components/icons/phosphor";
import {
  type HomeCapability,
  type HomeContent,
} from "@/lib/home/types";

import Header from "@/components/navigation/Header";
import DownloadCvButton from "@/components/home/download-cv-button";
import HelloBadge from "@/components/home/HelloBadge";
import MainPicPlaceholder from "@/components/home/MainPicPlaceholder";
import RoleCycler from "@/components/home/RoleCycler";
import TypeText from "@/components/home/TypeText";

import styles from "./home-page.module.css";
import { useI18n } from "@/components/i18n/I18nProvider";
import { localizedPath } from "@/lib/i18n/config";
import { useResponsiveSlide } from "@/hooks/useResponsiveSlide";
import { usePortraitTitleSpacing } from "@/hooks/usePortraitTitleSpacing";
import {
  useNavigationExperience,
  useRouteEntrance,
} from "@/components/navigation/NavigationExperienceProvider";

const HOME_MIN_SLIDE_HEIGHT = 560;

const HOME_CAPABILITY_ICONS: Record<HomeCapability["iconKey"], IconComponent> = {
  backend: DatabaseDuotoneIcon,
  ai: BrainDuotoneIcon,
  "secure-web": ShieldCheckDuotoneIcon,
  "cloud-devops": CloudArrowUpDuotoneIcon,
  quality: TestTubeDuotoneIcon,
};

function HomeCapabilityGrid({ capabilities, label }: { capabilities: HomeCapability[]; label: string }) {
  return (
    <section
      className={styles.capabilityGrid}
      aria-label={label}
      data-home-capabilities
    >
      <div className={styles.capabilityList}>
        {capabilities.map((capability) => {
          const CapabilityIcon = HOME_CAPABILITY_ICONS[capability.iconKey];

          return (
            <article
              className={styles.capabilityCard}
              data-home-capability={capability.id}
              key={capability.id}
            >
              <span className={styles.capabilityIconWrap} aria-hidden="true">
                <CapabilityIcon
                  className={styles.capabilityIcon}
                  aria-hidden="true"
                  data-home-capability-icon={capability.id}
                  focusable="false"
                />
              </span>
              <div className={styles.capabilityCopy}>
                <h2 className={styles.capabilityTitle}>{capability.title}</h2>
                <p className={styles.capabilityDescription}>
                  {capability.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

type HomePageProps = {
  content: HomeContent;
};

const HomePage: NextPage<HomePageProps> = ({ content }) => {
  const { locale, dictionary } = useI18n();
  const { markInternalNavigation } = useNavigationExperience();
  const routeEntrance = useRouteEntrance();
  const { scale: homeScale, style: homeSlideStyle } = useResponsiveSlide(
    HOME_MIN_SLIDE_HEIGHT,
  );
  const { titleRef, artboxRef, shiftY: portraitShiftY } = usePortraitTitleSpacing(homeScale);
  const [showHello, setShowHello] = useState(false);
  const [startIntro, setStartIntro] = useState(false);
  const [startName, setStartName] = useState(false);
  const [startRole, setStartRole] = useState(false);
  const roleWords = content.roleWords;
  const masterRole = /^(M\.Sc\.|Master|ماجستير)/i.test(roleWords[0] ?? "");
  const rolePhrases = roleWords.map((role, index) =>
    index === 0 || index === roleWords.length - 1
      ? `${content.rolePrefix}${role}`.trim()
      : role.trim(),
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setShowHello(true), 80);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      className={`home-page ${styles.root}`}
      data-home-layout="asymmetric-profile"
      data-viewport-page="home"
      data-viewport-profile="fit"
      data-route-entrance={routeEntrance}
      suppressHydrationWarning
    >
      <div
        className={`home-slide ${styles.slide}`}
        data-home-viewport="adaptive"
        data-home-slide-scale={homeScale.toFixed(3)}
        style={homeSlideStyle}
      >
        <div className={`home-shell ${styles.shell}`}>
          <Header disableRouteNavigation />

          <main id="main-content" tabIndex={-1} className={`home-main ${styles.main}`}>
            <section
              className={`home-hero-copy ${styles.copy}`}
              aria-labelledby="home-title"
              data-home-hero
            >
              <div className={`home-hello ${styles.mobileHello}`}>
                <HelloBadge
                  text={dictionary.home.hello}
                  className="home-hello-badge"
                  show={showHello}
                  onDone={() => setStartIntro(true)}
                />
              </div>

              <h1
                ref={titleRef}
                id="home-title"
                className={`home-title ${styles.titleBlock}`}
                data-home-title
              >
                {/* The full heading in the server HTML: the visible text types
                    itself in and starts empty, which crawlers, link previews
                    and screen readers would otherwise read as a blank title. */}
                <span className="sr-only">
                  {rolePhrases[0]
                    ? `${content.introPrefix}${content.displayName}${locale === "ar" ? "، " : ", "}${rolePhrases[0]}`
                    : `${content.introPrefix}${content.displayName}`}
                </span>
                <span
                  className={`home-name-mark ${styles.name}`}
                  aria-hidden="true"
                >
                    <TypeText
                      text={content.introPrefix}
                      start={startIntro}
                      speedMs={42}
                      onDone={() => setStartName(true)}
                      className={styles.nameLead}
                    />
                    <TypeText
                      text={content.displayName}
                      start={startName}
                      speedMs={70}
                      onDone={() => setStartRole(true)}
                      className={styles.nameAccent}
                    />
                </span>
                <span
                  className={`home-role-line ${styles.role} ${masterRole ? styles.masterRole : ""}`}
                  aria-hidden="true"
                  data-home-role-sequence={rolePhrases.join("|")}
                >
                  <span className={styles.roleVisual}>
                    <RoleCycler
                      start={startRole}
                      words={rolePhrases}
                      initialDelayMs={0}
                      firstDwellMs={1200}
                      dwellMs={520}
                      transitionMs={320}
                      className="home-role-word"
                    />
                  </span>
                </span>
              </h1>

              <div
                className="home-hero-actions"
                data-home-actions
              >
                <Link
                  href={localizedPath("/projects", locale)}
                  onClick={() => markInternalNavigation(localizedPath("/projects", locale))}
                  className="home-projects-cta"
                >
                  <span>{dictionary.home.viewProjects}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M5 19 19 5M8 5h11v11" />
                  </svg>
                </Link>
                <DownloadCvButton
                  className="home-download-cta"
                  href="/api/cv"
                  downloadCV={dictionary.home.downloadCv}
                  downloadingLabel={dictionary.home.downloading}
                  downloadedLabel={dictionary.home.downloaded}
                  errorLabel={dictionary.home.downloadError}
                />
              </div>

              <HomeCapabilityGrid capabilities={content.capabilities} label={dictionary.home.capabilitiesLabel} />
            </section>

            <section
              className={`home-stage ${styles.stage}`}
              aria-label={dictionary.home.portraitLabel}
              data-home-stage
            >
              <div
                className={`home-portrait-anchor ${styles.portraitAnchor}`}
                data-home-portrait
              >
                <div
                  ref={artboxRef}
                  className={`home-portrait-artbox ${styles.portraitArtbox}`}
                  style={{ "--home-portrait-shift-y": `${portraitShiftY}px` } as CSSProperties}
                >
                  <MainPicPlaceholder
                    className={styles.portraitImage}
                    src="/home/portfolio-cutout-1600.webp"
                    // Phones render the portrait wider than the viewport
                    // (about 122vw), so they get a large enough variant. Wider
                    // screens keep the larger source: the browser's own
                    // downscaling is visibly sharper than a tighter variant.
                    sizes="(max-width: 499px) 122vw, (max-width: 1199px) 100vw, 47vw"
                  />
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
