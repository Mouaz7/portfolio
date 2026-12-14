import { NextResponse } from "next/server";
import { REVALIDATE_SECONDS, sharedCacheHeaders } from "@/lib/cache";
import { localeFromQuery } from "@/lib/i18n/config";
import {
  getProjects,
  ProjectDatabaseError,
} from "@/lib/projects/data.server";
import { logServerError } from "@/lib/security/safe-logger.server";

// The locale comes from the query string, so the handler runs per request;
// the data itself is cached per locale for REVALIDATE_SECONDS.projects.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const locale = localeFromQuery(req.url);

    return NextResponse.json(await getProjects(locale), {
      headers: sharedCacheHeaders(REVALIDATE_SECONDS.projects),
    });
  } catch (error) {
    if (error instanceof ProjectDatabaseError) {
      logServerError("api.projects.database_failed", error.cause, {
        route: "/api/project",
      });
      return NextResponse.json({ error: "db" }, { status: 500 });
    }
    logServerError("api.projects.failed", error, { route: "/api/project" });
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}
