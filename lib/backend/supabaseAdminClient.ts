import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/backend/database.types";

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY
  ?? (process.env.NODE_ENV === "test" ? "test-service-role-key" : undefined);

if (!url) {
  throw new Error("Missing Supabase URL. Set SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL.");
}

if (!secretKey) {
  throw new Error("Missing SUPABASE_SECRET_KEY for an administrative operation.");
}

const ADMIN_REQUEST_TIMEOUT_MS = 10_000;

/**
 * fetch for every administrative request (database, Storage and Auth): a
 * stalled Supabase call fails after ADMIN_REQUEST_TIMEOUT_MS instead of
 * holding the route, and its lease, open. The deadline covers the response
 * body too, so a slow Storage download stops as well.
 *
 * The timeout is raised as an AbortError. PostgREST retries a GET that fails
 * with any other error (a TimeoutError included) up to three times, so a
 * stalled read would otherwise take about four timeouts plus the back-off.
 */
export async function fetchWithTimeout(
  input: Parameters<typeof fetch>[0],
  init: RequestInit = {},
  timeoutMs = ADMIN_REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  try {
    return await fetch(input, { ...init, signal });
  } catch (error) {
    if (timeout.aborted && !init.signal?.aborted) {
      throw new DOMException("Supabase request timed out", "AbortError");
    }
    throw error;
  }
}

export const supabaseAdmin = createClient<Database>(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
  global: { fetch: fetchWithTimeout },
});
