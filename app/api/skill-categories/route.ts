import { NextResponse } from "next/server";
import { REVALIDATE_SECONDS, sharedCacheHeaders } from "@/lib/cache";
import { localeFromQuery } from "@/lib/i18n/config";
import {
  getSkillCategories,
} from "@/lib/skills/data.server";
import { logServerError } from "@/lib/security/safe-logger.server";

// Locale is selected from the request query string, so the handler runs per
// request; the underlying result is still cached per locale with
// `unstable_cache` for REVALIDATE_SECONDS.skills.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const locale = localeFromQuery(request.url);
    const categories = await getSkillCategories(locale);
    return NextResponse.json(categories, { headers: sharedCacheHeaders(REVALIDATE_SECONDS.skills) });
  } catch (error) {
    logServerError("api.skill_categories.database_failed", error, {
      route: "/api/skill-categories",
    });
    return NextResponse.json({ error: "db" }, { status: 500 });
  }
}
