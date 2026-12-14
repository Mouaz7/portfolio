import ProjectsPage from "@/app/projects/projects-page";
import { localizedPageMetadata } from "@/lib/page-metadata";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import { getProjects } from "@/lib/projects/data.server";
import { initialRepositoryStats } from "@/lib/projects/initial-stats.server";
import { logServerError } from "@/lib/security/safe-logger.server";
import { requestedProjectTechnology } from "@/lib/projects/technology-filter";
import type { Project } from "@/lib/projects/types";

export const generateMetadata = () => localizedPageMetadata("projects", "/projects");

/**
 * The time this request was rendered. The page is rendered per request (it
 * reads searchParams), so this is the visitor's "now" within a second or two.
 */
function requestTime(): number {
  // Browser tests pin the clock (PORTFOLIO_FIXED_NOW) so "Updated 4 days ago"
  // never changes a screenshot. It is never set in production.
  const pinned = Date.parse(process.env.PORTFOLIO_FIXED_NOW ?? "");
  return Number.isFinite(pinned) ? pinned : Date.now();
}

type PageProps = {
  searchParams: Promise<{ technology?: string | string[] }>;
};

export default async function Page({ searchParams }: PageProps) {
  const initialTechnology = requestedProjectTechnology((await searchParams).technology);
  const locale = await getRequestLocale();
  let projects: Project[];
  try {
    projects = await getProjects(locale);
  } catch (error) {
    logServerError("page.projects.initial_data_failed", error, {
      route: "/projects",
    });
    return <ProjectsPage initialLoadFailed initialTechnology={initialTechnology} />;
  }
  const repositoryStats = await initialRepositoryStats(projects);
  return (
    <ProjectsPage
      initialProjects={projects}
      initialRepositoryStats={repositoryStats}
      initialTechnology={initialTechnology}
      // "Updated 3 days ago" is measured from this one server time, so the
      // server HTML and the hydration render print the same words.
      renderedAt={requestTime()}
    />
  );
}
