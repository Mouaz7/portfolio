"use client";
import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
  type FC,
  type ReactElement,
} from "react";
import Link from "next/link";
import Header from "@/components/navigation/Header";
import { type Project } from "@/lib/projects/types";
import {
  githubUrlToFullName,
  PROJECT_CATEGORY_ORDER,
  type ProjectCategory,
} from "@/lib/projects/githubSync";
import ProjectCard from "@/components/project/ProjectCard";
import RepositoryUpdated from "@/components/project/RepositoryUpdated";
import MobileGitGraph from "@/components/project/MobileGitGraph";
import PageLoadingStage from "@/components/ui/PageLoadingStage";
import StateBlock from "@/components/ui/StateBlock";
import { useLayoutMeasured, useMediaQuery, usePrefersReducedMotion } from "@/hooks/useMediaQuery";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { useI18n } from "@/components/i18n/I18nProvider";
import { localeTag, localizedPath } from "@/lib/i18n/config";
import { matchesProjectTechnology, visibleProjectTechnologies } from "@/lib/projects/technology-filter";
import {
  filterAndSortProjects,
  groupProjectsByCategory,
  type RepositorySort,
  type RepositoryTypeFilter,
} from "@/lib/projects/filter";
import type { RepositoryStats } from "@/lib/projects/repository-stats.server";
import { useRouteEntrance } from "@/components/navigation/NavigationExperienceProvider";
import { fetchJson, reportFetchFailure } from "@/lib/client/fetch-json";

const PROJECT_CATEGORY_TONES: Record<
  ProjectCategory,
  { accent: string; accentRgb: string; branchRgb: string }
> = {
  "Full-Stack": {
    accent: "rgb(8, 185, 190)",
    accentRgb: "8, 185, 190",
    branchRgb: "238, 112, 82",
  },
  Build: {
    accent: "rgb(218, 130, 37)",
    accentRgb: "218, 130, 37",
    branchRgb: "8, 185, 190",
  },
  Mobile: {
    accent: "rgb(38, 139, 253)",
    accentRgb: "38, 139, 253",
    branchRgb: "168, 85, 247",
  },
  Systems: {
    accent: "rgb(57, 191, 137)",
    accentRgb: "57, 191, 137",
    branchRgb: "218, 130, 37",
  },
};

const MOBILE_PROJECTS_BREAKPOINT = "(max-width: 540px)";
const SCREEN_READER_ONLY: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  borderWidth: 0,
};


const LANGUAGE_COLORS: Record<string, string> = {
  c: "#555555",
  "c++": "#f34b7d",
  ejs: "#a91e50",
  java: "#b07219",
  javascript: "#f1e05a",
  kotlin: "#a97bff",
  python: "#3572a5",
  react: "#61dafb",
  "react native": "#61dafb",
  typescript: "#3178c6",
};

function getLanguageColor(language: string | null | undefined) {
  if (!language) return "#8b949e";
  return LANGUAGE_COLORS[language.toLowerCase()] ?? "#39b98a";
}

function isSecondaryProject(index: number, total: number) {
  return total >= 3 && index % 3 === 1 && index < total - 1;
}

type ProjectsPageProps = {
  initialLoadFailed?: boolean;
  initialProjects?: Project[];
  initialRepositoryStats?: Record<string, RepositoryStats>;
  initialTechnology?: string | null;
  /** Server render time (ms) that "Updated … ago" is measured from. */
  renderedAt?: number;
};

const ProjectsPageClient: FC<ProjectsPageProps> = ({
  initialLoadFailed = false,
  initialProjects,
  initialRepositoryStats,
  initialTechnology = null,
  renderedAt,
}) => {
  const { locale, dictionary, format } = useI18n();
  const routeEntrance = useRouteEntrance();
  const copy = dictionary.projects;
  const prefersReducedMotion = usePrefersReducedMotion();
  const hasInitialProjects = initialProjects !== undefined;
  const [projects, setProjects] = useState<Project[]>(initialProjects ?? []);
  const [loading, setLoading] = useState(!hasInitialProjects);
  const [error, setError] = useState<string | null>(
    initialLoadFailed ? copy.loadError : null,
  );
  const [openCategory, setOpenCategory] = useState<string | null>(
    initialProjects?.find((project) => matchesProjectTechnology(project, initialTechnology ?? "all"))?.category ?? null,
  );
  const [nextCategory, setNextCategory] = useState<string | null>(null);
  const [isCategoryExiting, setIsCategoryExiting] = useState(false);
  // Set by the visitor's first category choice; the count is announced from
  // then on, not on page load.
  const [categoryChosen, setCategoryChosen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [repositoryType, setRepositoryType] =
    useState<RepositoryTypeFilter>("all");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [technologyFilter, setTechnologyFilter] = useState(initialTechnology ?? "all");
  const [repositorySort, setRepositorySort] =
    useState<RepositorySort>("default");
  const [repositoryStats, setRepositoryStats] = useState<
    Record<string, RepositoryStats>
  >(initialRepositoryStats ?? {});
  const isMobileLayout = useMediaQuery(MOBILE_PROJECTS_BREAKPOINT);
  // The server cannot know the screen width. Until the layout is measured
  // (server HTML and the hydration render) both layouts are rendered and CSS
  // shows the right one ([data-projects-ssr] in projects-and-contact.css), so
  // phones no longer get the desktop list first and then jump to the mobile one.
  const layoutKnown = useLayoutMeasured();
  const renderMobile = !layoutKnown || isMobileLayout;
  const renderDesktop = !layoutKnown || !isMobileLayout;
  const ssrLayout = (layout: "mobile" | "desktop") => (layoutKnown ? undefined : layout);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTechnologyFilter(initialTechnology ?? "all");
    setLanguageFilter("all");
  }, [initialTechnology]);

  // Fetch projects from API
  useEffect(() => {
    if (hasInitialProjects) {
      setLoading(false);
      return;
    }
    let off = false;
    setLoading(true);
    const fetchProjects = async () => {
      try {
        setError(null);
        const data = await fetchJson<Project[]>(`/api/project?locale=${locale}`);
        if (off) return;
        setProjects(data);

        // Set first category as open by default
        if (data.length > 0) {
          const firstCategory = data.find((project: Project) =>
            matchesProjectTechnology(project, initialTechnology ?? "all"),
          )?.category ?? data[0].category;
          setOpenCategory(firstCategory);
        }
      } catch (err) {
        if (off) return;
        reportFetchFailure("projects", err);
        setError(copy.loadError);
      } finally {
        if (!off) setLoading(false);
      }
    };

    fetchProjects();
    return () => { off = true; };
  }, [copy.loadError, hasInitialProjects, initialTechnology, locale]);

  useEffect(() => {
    if (initialRepositoryStats) {
      setRepositoryStats(initialRepositoryStats);
      return;
    }
    const repositories = Array.from(
      new Set(
        projects
          .filter((project) => project.visibility !== "private")
          .map((project) => githubUrlToFullName(project.github_url))
          .filter(Boolean),
      ),
    );

    if (repositories.length === 0) {
      setRepositoryStats({});
      return;
    }

    const controller = new AbortController();

    fetch("/api/github/repo-stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repositories }),
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (
          typeof data === "object" &&
          data !== null &&
          "stats" in data &&
          typeof (data as { stats?: unknown }).stats === "object" &&
          (data as { stats?: unknown }).stats !== null
        ) {
          setRepositoryStats(
            (data as { stats: Record<string, RepositoryStats> }).stats,
          );
        }
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setRepositoryStats({});
        }
      });

    return () => controller.abort();
  }, [initialRepositoryStats, projects]);

  // Group projects by category
  const technologyProjects = projects.filter((project) =>
    matchesProjectTechnology(project, technologyFilter),
  );
  const projectsByCategory = groupProjectsByCategory(technologyProjects);

  const visibleCategories = PROJECT_CATEGORY_ORDER.filter((category) => projectsByCategory[category]?.length > 0);
  const activeCategory = visibleCategories.find((category) => category === openCategory)
    ?? visibleCategories[0]
    ?? null;
  // The list scrolls inside its own box; Back returns to the same place in
  // the same category.
  const listShown = !loading && !error && projects.length > 0;
  useScrollMemory(() => scrollerRef.current, {
    enabled: listShown,
    context: activeCategory ?? undefined,
  });
  const categoryProjects = activeCategory
    ? projectsByCategory[activeCategory] ?? []
    : [];
  const availableLanguages = Array.from(
    new Set(categoryProjects.flatMap((project) => project.languages)),
  ).sort((left, right) => left.localeCompare(right, localeTag(locale)));
  const displayedProjects = filterAndSortProjects(categoryProjects, {
    search: searchQuery,
    language: languageFilter,
    type: repositoryType,
    sort: repositorySort,
    stats: repositoryStats,
    collation: localeTag(locale),
  });
  const filtersActive = searchQuery.trim() !== "" || languageFilter !== "all" || repositoryType !== "all";
  const clearFilters = () => {
    setSearchQuery("");
    setLanguageFilter("all");
    setRepositoryType("all");
  };
  const lastSecondaryProjectIndex = displayedProjects.reduce(
    (lastIndex, _project, index) =>
      isSecondaryProject(index, displayedProjects.length) ? index : lastIndex,
    -1,
  );

  const getCategoryTone = (category: ProjectCategory) => {
    const tone = PROJECT_CATEGORY_TONES[category];

    return {
      "--shell-accent-rgb": tone.accentRgb,
      "--rail-primary-rgb": tone.accentRgb,
      "--rail-secondary-rgb": tone.branchRgb,
    } as CSSProperties;
  };

  const selectCategory = (category: string) => {
    if (category === activeCategory || isCategoryExiting) return;
    setCategoryChosen(true);
    setLanguageFilter("all");
    if (prefersReducedMotion) {
      setOpenCategory(category);
      return;
    }
    setNextCategory(category);
    setIsCategoryExiting(true);
  };

  const finishCategoryExit = (event: AnimationEvent<HTMLDivElement>) => {
    if (
      event.target !== event.currentTarget ||
      !isCategoryExiting ||
      !nextCategory
    ) {
      return;
    }

    setOpenCategory(nextCategory);
    setNextCategory(null);
    setIsCategoryExiting(false);
  };

  return (
    <div
      className="flex h-dvh min-h-0 flex-col overflow-hidden"
      data-viewport-page="projects"
      data-route-entrance={routeEntrance}
      data-viewport-profile={isMobileLayout ? "accessible-overflow" : "fit"}
    >
      <Header />

      {/* Background is the shared global WebGL nebula (see app/layout.tsx) */}
      <main
        id="main-content"
        tabIndex={-1}
        className="projects-main relative flex min-h-0 flex-1 flex-col overflow-hidden px-4 py-6 sm:px-6 md:px-8 md:py-8 lg:px-12"
      >
        <h1 className="sr-only">{copy.title}</h1>
        {/* Content - NO SCROLLING */}
        <div className="projects-stage relative z-10 flex flex-col h-full max-w-[1800px] mx-auto w-full overflow-hidden">
        {/* Loading State */}
        {loading && (
          <PageLoadingStage text={copy.loading} noun={copy.title} />
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="flex items-center justify-center h-full">
            <StateBlock
              tone="error"
              title={error}
              action={{ label: dictionary.common.retry, onClick: () => window.location.reload() }}
            />
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && projects.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <StateBlock headingLevel={2} title={copy.emptyTitle} body={copy.emptyBody} />
          </div>
        )}

        {/* Projects List */}
        {!loading && !error && projects.length > 0 && (
          <div
            className="projects-shell h-full flex flex-col px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 py-3 sm:py-4 md:py-6 gap-3 sm:gap-4 md:gap-5 rounded-[28px]"
          >
            {renderDesktop && (
              <div className="projects-repository-toolbar" data-projects-ssr={ssrLayout("desktop")}>
                <h2 className="projects-repository-title">{copy.repositories}</h2>

                <label className="projects-repository-search">
                  <span className="sr-only">{copy.search}</span>
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <circle cx="7" cy="7" r="4.75" stroke="currentColor" strokeWidth="1.5" />
                    <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder={copy.search}
                  />
                </label>

                <div className="projects-repository-controls">
                  <label className="projects-repository-select-wrap">
                    <span className="sr-only">{copy.repositoryType}</span>
                    <select
                      aria-label={copy.repositoryType}
                      value={repositoryType}
                      onChange={(event) =>
                        setRepositoryType(
                          event.target.value as RepositoryTypeFilter,
                        )
                      }
                    >
                      <option value="all">{copy.type}</option>
                      <option value="public">{copy.public}</option>
                      <option value="source">{copy.sources}</option>
                      <option value="fork">{copy.forks}</option>
                      <option value="archived">{copy.archived}</option>
                    </select>
                    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                      <path d="m4.4 6 3.6 4 3.6-4Z" />
                    </svg>
                  </label>

                  <label className="projects-repository-select-wrap">
                    <span className="sr-only">{copy.repositoryLanguage}</span>
                    <select
                      aria-label={copy.repositoryLanguage}
                      value={languageFilter}
                      onChange={(event) => setLanguageFilter(event.target.value)}
                    >
                      <option value="all">{dictionary.common.language}</option>
                      {availableLanguages.map((language) => (
                        <option key={language} value={language}>
                          {language}
                        </option>
                      ))}
                    </select>
                    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                      <path d="m4.4 6 3.6 4 3.6-4Z" />
                    </svg>
                  </label>

                  <label className="projects-repository-select-wrap">
                    <span className="sr-only">{copy.sortRepositories}</span>
                    <select
                      aria-label={copy.sortRepositories}
                      value={repositorySort}
                      onChange={(event) =>
                        setRepositorySort(event.target.value as RepositorySort)
                      }
                    >
                      <option value="default">{copy.sort}</option>
                      <option value="name">{copy.name}</option>
                      <option value="stars">{copy.stars}</option>
                      <option value="forks">{copy.forks}</option>
                      <option value="updated">{copy.recentlyUpdated}</option>
                    </select>
                    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                      <path d="m4.4 6 3.6 4 3.6-4Z" />
                    </svg>
                  </label>
                </div>
              </div>
            )}

            {technologyFilter !== "all" && (
              <div className="projects-technology-filter" data-active-technology={technologyFilter}>
                <span>{format(copy.showingTechnology, { name: technologyFilter })}</span>
                <Link href={localizedPath("/projects", locale)}>{copy.clearTechnology}</Link>
              </div>
            )}

            {/* Category Selector */}
            <div className="flex-shrink-0">
              <div className="projects-filter-bank mx-auto flex w-full max-w-5xl flex-wrap justify-center gap-2 sm:gap-2.5 md:gap-3">
                {visibleCategories.map((category) => {
                  const isActive = activeCategory === category;
                  const projectCount = projectsByCategory[category].length;
                  const filterTone = getCategoryTone(category);
                  
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => selectCategory(category)}
                      aria-pressed={isActive}
                      data-active={isActive}
                      className="projects-filter-chip relative px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 sm:py-2 md:py-2.5 rounded-lg sm:rounded-xl font-semibold text-xs sm:text-sm md:text-base transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-300 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--navigation-accent)]"
                      style={filterTone}
                    >
                      <span className="projects-filter-chip-label relative z-[1] flex items-center gap-1.5 sm:gap-2">
                        {copy.categories[category as keyof typeof copy.categories] ?? category}
                        <span 
                          className="projects-filter-count text-[10px] sm:text-xs px-1 sm:px-1.5 py-0.5 rounded-full font-bold"
                        >
                          {projectCount}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {renderMobile && (
              // Phones hide the desktop toolbar and its "Repositories" h2; keep
              // the heading order (h1 → h2 → h3) for screen readers.
              // Inline styles: ".projects-shell > *" sets position: relative,
              // which would otherwise put this sr-only heading into the layout.
              <h2 className="sr-only" style={SCREEN_READER_ONLY} data-projects-ssr={ssrLayout("mobile")}>{copy.repositories}</h2>
            )}
            {renderMobile && (
              <div className="projects-mobile-git-head" aria-hidden="true" data-projects-ssr={ssrLayout("mobile")}>
                <span className="projects-mobile-terminal-prompt">
                  $ git log --graph {activeCategory ?? "portfolio"}
                </span>
                <span className="projects-mobile-contributions">
                  {Array.from({ length: 14 }, (_, index) => (
                    <i key={index} data-level={(index * 7 + 3) % 5} />
                  ))}
                </span>
                <span className="projects-mobile-build-status">{copy.actionsPassed}</span>
              </div>
            )}

            {/* Announces how many repositories the category, search and
                filters leave. Outside the list, which is rebuilt for each
                category, so the region stays and its new text is read. */}
            <p role="status" className="sr-only" style={SCREEN_READER_ONLY}>
              {categoryChosen && activeCategory && !isCategoryExiting
                ? format(copy.categoryRepositoriesShown, {
                  category: copy.categories[activeCategory as keyof typeof copy.categories] ?? activeCategory,
                  count: displayedProjects.length,
                })
                : filtersActive
                  ? format(copy.repositoriesShown, { count: displayedProjects.length })
                  : ""}
            </p>

            {/* Horizontal List Layout */}
            <div ref={scrollerRef} className="projects-shell-scroller flex-1 min-h-0 overflow-auto scrollbar-thin scrollbar-thumb-cornflowerblue-100/30 scrollbar-track-transparent">
              {!activeCategory && (
                <StateBlock compact icon="search" title={copy.noMatches} />
              )}
              {activeCategory && projectsByCategory[activeCategory] && (
                  <div
                    key={activeCategory}
                    data-active-category={activeCategory}
                    style={getCategoryTone(activeCategory as ProjectCategory)}
                    onAnimationEnd={finishCategoryExit}
                    className={`projects-project-grid projects-category-content w-full max-w-[1500px] mx-auto px-4 sm:px-6 md:px-8 py-4 ${
                      !prefersReducedMotion ? (isCategoryExiting ? "projects-category-exit" : "projects-category-enter") : ""
                    }`}
                  >
                    {renderMobile && (layoutKnown ? (
                      <MobileGitGraph nodeCount={displayedProjects.length} />
                    ) : (
                      <div data-projects-ssr="mobile" style={{ display: "contents" }}>
                        <MobileGitGraph nodeCount={displayedProjects.length} />
                      </div>
                    ))}
                    {displayedProjects.map((project, idx) => {
                      const category = project.category as ProjectCategory;
                      const tone = PROJECT_CATEGORY_TONES[category];
                      const repository = githubUrlToFullName(project.github_url);
                      const stats = repositoryStats[repository];
                      const primaryLanguage =
                        stats?.language ?? project.languages[0] ?? null;
                      const projectTone = {
                        "--card-accent-rgb": tone.accentRgb,
                        "--projects-language-color":
                          getLanguageColor(primaryLanguage),
                      } as CSSProperties;

                      let mobileCard: ReactElement | null = null;
                      if (renderMobile) {
                        const isSecondaryRail = isSecondaryProject(
                          idx,
                          displayedProjects.length,
                        );
                        const branchName =
                          idx === 0
                            ? "main"
                            : isSecondaryRail
                              ? "feature/ui"
                              : "develop";

                        mobileCard = (
                          <div
                            className="projects-mobile-card-wrap"
                            data-projects-ssr={ssrLayout("mobile")}
                            style={projectTone}
                            data-rail={isSecondaryRail ? "secondary" : "primary"}
                            data-last={
                              idx === displayedProjects.length - 1
                                ? "true"
                                : undefined
                            }
                            data-git-event={
                              idx === 0 && lastSecondaryProjectIndex >= 0
                                ? format(copy.gitEvents.branchCreated, { branch: "feature/ui" })
                                : idx === lastSecondaryProjectIndex
                                  ? format(copy.gitEvents.pullRequestMerged, { branch: "main" })
                                  : isSecondaryRail
                                    ? format(copy.gitEvents.commitPushed, { branch: "feature/ui" })
                                    : idx < lastSecondaryProjectIndex
                                      ? format(copy.gitEvents.commitPushed, { branch: "main" })
                                      : format(copy.gitEvents.releaseTagged, { tag: "v1.0" })
                            }
                          >
                            <ProjectCard
                              project={project}
                              highlightTechnologies={[technologyFilter, searchQuery]}
                              index={idx}
                              branchName={branchName}
                              categoryColor={{ accent: tone.accent }}
                              repositoryStats={stats}
                              renderedAt={renderedAt}
                            />
                          </div>
                        );
                      }
                      // Same element shape before and after the layout is measured
                      // (keyed Fragment with a mobile and a desktop slot), so the
                      // card that stays is not remounted and its entrance
                      // animation does not replay after hydration.
                      if (!renderDesktop) {
                        return (
                          <Fragment key={project.id}>
                            {mobileCard}
                            {null}
                          </Fragment>
                        );
                      }

                      const technologies = visibleProjectTechnologies(project.languages, {
                        highlight: [technologyFilter, searchQuery],
                      });
                      const desktopRow = (
                        <div
                          className="projects-project-row rounded-[22px] p-3 sm:p-4 transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-300"
                          data-projects-ssr={ssrLayout("desktop")}
                          style={projectTone}
                        >
                          <div className="projects-project-stack">
                            <div className="projects-project-topline">
                              <div className="projects-repo-heading min-w-0">
                                <svg
                                  className="projects-repo-icon"
                                  viewBox="0 0 16 16"
                                  fill="currentColor"
                                  aria-hidden="true"
                                >
                                  <path d="M2 2.75A1.75 1.75 0 0 1 3.75 1h8.5A1.75 1.75 0 0 1 14 2.75v10.5a.75.75 0 0 1-1.5 0v-.5H4a1 1 0 0 0 0 2h2.25a.75.75 0 0 1 0 1.5H4a2.5 2.5 0 0 1-2.5-2.5v-11Zm10.5 8.5v-8.5a.25.25 0 0 0-.25-.25h-8.5a.25.25 0 0 0-.25.25v8.693c.16-.034.327-.052.5-.052h8.5Z" />
                                </svg>
                                {project.visibility !== "private" ? (
                                  <a
                                    href={project.github_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={format(dictionary.common.open, { name: project.title })}
                                    className="projects-project-title-link min-w-0"
                                  >
                                    <h3 dir="auto" lang={project.title_lang} className="projects-project-title line-clamp-1">{project.title}</h3>
                                  </a>
                                ) : (
                                  <h3 dir="auto" lang={project.title_lang} className="projects-project-title line-clamp-1">{project.title}</h3>
                                )}
                                <span className="projects-visibility-badge">
                                  {project.visibility !== "private" ? copy.public : copy.comingSoon}
                                </span>
                              </div>
                            </div>

                            <div className="projects-project-body">
                              <div className="projects-project-copy min-w-0">
                                <p dir="auto" lang={project.description_lang} className="projects-project-description line-clamp-2">
                                  {project.description}
                                </p>

                                <div className="projects-tech-list">
                                  {technologies.shown.map((lang) => (
                                    <span key={lang} className="projects-tech-chip">
                                      {lang}
                                    </span>
                                  ))}
                                  {technologies.hidden.length > 0 && (
                                    <span
                                      className="projects-tech-chip projects-tech-more"
                                      title={technologies.hidden.join(", ")}
                                    >
                                      <span aria-hidden="true">+{technologies.hidden.length}</span>
                                      <span className="sr-only">
                                        {format(copy.moreTechnologies, {
                                          count: technologies.hidden.length,
                                          names: technologies.hidden.join(", "),
                                        })}
                                      </span>
                                    </span>
                                  )}
                                </div>

                                <div className="projects-repo-metadata">
                                  {primaryLanguage && (
                                    <span className="projects-primary-language">
                                      <span
                                        aria-hidden="true"
                                        className="projects-language-dot"
                                      />
                                      {primaryLanguage}
                                    </span>
                                  )}
                                  {stats && (
                                    <>
                                      <span className="projects-repository-stat">
                                        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                          <path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.193a.75.75 0 0 1-1.088.79L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.719-4.193-3.046-2.97a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Zm0 2.445L6.615 5.502a.75.75 0 0 1-.565.41l-3.098.45 2.242 2.186a.75.75 0 0 1 .216.664l-.529 3.085 2.77-1.456a.75.75 0 0 1 .698 0l2.77 1.456-.529-3.085a.75.75 0 0 1 .216-.664l2.242-2.186-3.098-.45a.75.75 0 0 1-.565-.41L8 2.695Z" />
                                        </svg>
                                        <span aria-hidden="true">{stats.stars}</span>
                                        <span className="sr-only">
                                          {format(copy.statCount, { label: copy.stars, count: stats.stars })}
                                        </span>
                                      </span>
                                      <span className="projects-repository-stat">
                                        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                          <path d="M5 3.25a2.25 2.25 0 1 1-3 2.122v5.256a2.251 2.251 0 1 1 1.5 0V7.372A5.5 5.5 0 0 0 8.25 10.1v.528a2.251 2.251 0 1 1 1.5 0V10.1a5.5 5.5 0 0 0 4.75-2.728V5.372a2.25 2.25 0 1 1 1.5 0v2.172a7 7 0 0 1-6.25 4.045v-.961a2.251 2.251 0 0 1-1.5 0v.961A7 7 0 0 1 2 7.544V5.372A2.25 2.25 0 0 1 5 3.25Z" />
                                        </svg>
                                        <span aria-hidden="true">{stats.forks}</span>
                                        <span className="sr-only">
                                          {format(copy.statCount, { label: copy.forks, count: stats.forks })}
                                        </span>
                                      </span>
                                    </>
                                  )}
                                  <RepositoryUpdated
                                    stats={stats}
                                    renderedAt={renderedAt}
                                    className="projects-repository-updated"
                                  />
                                  {stats?.homepage && (
                                    <a
                                      href={stats.homepage}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="projects-live-link"
                                    >
                                      {copy.live}
                                      <span aria-hidden="true"> ↗</span>
                                      <span className="sr-only"> {format(copy.linkContext, { name: project.title })}</span>
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                      return (
                        <Fragment key={project.id}>
                          {mobileCard}
                          {desktopRow}
                        </Fragment>
                      );
                    })}
                    {renderMobile && displayedProjects.length === 1 && (
                      <div className="projects-mobile-end-state" role="status" data-projects-ssr={ssrLayout("mobile")}>
                        <span className="projects-mobile-end-dot" aria-hidden="true" />
                        <strong>{copy.endOfHistory}</strong>
                        <span aria-hidden="true">·</span>
                        <code>main</code>
                        <span aria-hidden="true">·</span>
                        <span>{format(copy.repositoryCount, { count: 1 })}</span>
                      </div>
                    )}
                    {displayedProjects.length === 0 && (
                      <StateBlock
                        compact
                        icon="search"
                        title={copy.noMatches}
                        action={filtersActive ? { label: copy.clearFilters, onClick: clearFilters } : undefined}
                        style={{ gridColumn: "1 / -1" }}
                      />
                    )}
                  </div>
                )}
            </div>
          </div>
        )}
        </div>
      </main>
    </div>
  );
};

export default ProjectsPageClient;
