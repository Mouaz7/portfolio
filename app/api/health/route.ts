import { NextResponse } from "next/server";
import { assertProductionSecurityConfig } from "@/lib/security/production-config";
import { logServerError, safeLog } from "@/lib/security/safe-logger.server";

// Each entry is met when any one of its names is set. The Supabase URL and
// read key are accepted under the server or the NEXT_PUBLIC_ name, as the
// clients read them.
const REQUIRED_PRODUCTION_SETTINGS: ReadonlyArray<readonly string[]> = [
  ["CONTACT_TO"],
  ["CV_STORAGE_BUCKET"],
  ["CV_STORAGE_OBJECT"],
  ["SMTP_HOST"],
  ["SMTP_PASS"],
  ["SMTP_USER"],
  ["SUPABASE_SECRET_KEY"],
  ["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"],
  ["SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"],
];

// Never cached: the uptime check must see the current state, not a CDN copy.
const HEALTH_CACHE = "no-store";

export async function GET() {
  try {
    assertProductionSecurityConfig();
    if (process.env.NODE_ENV === "production") {
      const missing = REQUIRED_PRODUCTION_SETTINGS.filter(
        (names) => !names.some((name) => process.env[name]?.trim()),
      );
      if (missing.length > 0) {
        safeLog("error", "api.health.settings_missing", {
          code: "production_settings_missing",
          count: missing.length,
          route: "/api/health",
          status: 503,
        });
        return NextResponse.json(
          { ok: false },
          { status: 503, headers: { "Cache-Control": "no-store" } },
        );
      }
    }

    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": HEALTH_CACHE } },
    );
  } catch (error) {
    logServerError("api.health.configuration_invalid", error, {
      route: "/api/health",
      status: 503,
    });
    return NextResponse.json(
      { ok: false },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
