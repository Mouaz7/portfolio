import { NextResponse } from "next/server";
import { supabase } from "@/lib/backend/supabaseClient";
import { assertProductionSecurityConfig } from "@/lib/security/production-config";
import { hasValidBearerSecret } from "@/lib/security/bearer-secret.server";
import { logServerError } from "@/lib/security/safe-logger.server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// The database round trip must answer well inside a monitor's own timeout.
const DATABASE_CHECK_TIMEOUT_MS = 3_000;

export async function GET(request: Request) {
  if (!hasValidBearerSecret(request, [process.env.CRON_SECRET])) {
    return NextResponse.json(
      { ok: false },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    assertProductionSecurityConfig();
    // A HEAD request for one public row: a real round trip through PostgREST
    // and RLS that returns no data.
    const { error } = await supabase
      .from("site_profile")
      .select("id", { head: true })
      .limit(1)
      .abortSignal(AbortSignal.timeout(DATABASE_CHECK_TIMEOUT_MS));
    if (error) throw error;
    return NextResponse.json(
      { ok: true, status: "ok" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    logServerError("api.internal.health.failed", error, {
      route: "/api/internal/health",
      status: 503,
    });
    return NextResponse.json(
      { ok: false, status: "degraded" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
