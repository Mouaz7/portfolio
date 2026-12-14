import { NextResponse } from "next/server";
import { REVALIDATE_SECONDS, sharedCacheHeaders } from "@/lib/cache";
import { localeFromQuery } from "@/lib/i18n/config";
import {
  getJourney,
} from "@/lib/journey/data.server";
import { logServerError } from "@/lib/security/safe-logger.server";

// The locale comes from the query string, so the handler runs per request;
// the data itself is cached per locale for REVALIDATE_SECONDS.journey.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const locale = localeFromQuery(request.url);
    return NextResponse.json(await getJourney(locale), {
      headers: sharedCacheHeaders(REVALIDATE_SECONDS.journey),
    });
  } catch (error) {
    logServerError("api.journey.database_failed", error, {
      route: "/api/journey",
    });
    return NextResponse.json({ error: "db" }, { status: 500 });
  }
}
