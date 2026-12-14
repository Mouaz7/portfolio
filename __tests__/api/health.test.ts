/**
 * @jest-environment node
 */

import { GET as getHealth } from "@/app/api/health/route";
import { GET as getInternalHealth } from "@/app/api/internal/health/route";
import { supabase } from "@/lib/backend/supabaseClient";

jest.mock("@/lib/backend/supabaseClient", () => ({
  supabase: {
    from: jest.fn(),
  },
}));

describe("health routes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.CRON_SECRET = "cron-secret";
  });

  it("returns a short-cached shallow public health response without database work", async () => {
    const response = await getHealth();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(response.headers.get("Cache-Control")).toBe(
      "no-store",
    );
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("returns an uncached 503 when production settings are missing", async () => {
    const env = process.env as Record<string, string | undefined>;
    const original = { NODE_ENV: env.NODE_ENV, SMTP_PASS: env.SMTP_PASS };
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    env.NODE_ENV = "production";
    delete env.SMTP_PASS;
    try {
      const response = await getHealth();
      expect(response.status).toBe(503);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      await expect(response.json()).resolves.toEqual({ ok: false });
    } finally {
      env.NODE_ENV = original.NODE_ENV;
      if (original.SMTP_PASS === undefined) delete env.SMTP_PASS;
      else env.SMTP_PASS = original.SMTP_PASS;
      consoleError.mockRestore();
    }
  });

  it("requires a strict Bearer token for the uncached deep health check", async () => {
    const missing = await getInternalHealth(
      new Request("https://portfolio.test/api/internal/health"),
    );
    const malformed = await getInternalHealth(
      new Request("https://portfolio.test/api/internal/health", {
        headers: { Authorization: "Token cron-secret" },
      }),
    );

    expect(missing.status).toBe(401);
    expect(malformed.status).toBe(401);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("checks Supabase only after internal authorization", async () => {
    const abortSignal = jest.fn().mockResolvedValue({ error: null });
    const limit = jest.fn().mockReturnValue({ abortSignal });
    const select = jest.fn().mockReturnValue({ limit });
    (supabase.from as jest.Mock).mockReturnValue({ select });

    const response = await getInternalHealth(
      new Request("https://portfolio.test/api/internal/health", {
        headers: { Authorization: "Bearer cron-secret" },
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(supabase.from).toHaveBeenCalledWith("site_profile");
    expect(select).toHaveBeenCalledWith("id", { head: true });
    expect(limit).toHaveBeenCalledWith(1);
    expect(abortSignal).toHaveBeenCalledWith(expect.any(AbortSignal));
    await expect(response.json()).resolves.toEqual({ ok: true, status: "ok" });
  });

  it("fails the deep check closed when Supabase is unavailable", async () => {
    const abortSignal = jest.fn().mockResolvedValue({
      error: { message: "database unavailable" },
    });
    const limit = jest.fn().mockReturnValue({ abortSignal });
    const select = jest.fn().mockReturnValue({ limit });
    (supabase.from as jest.Mock).mockReturnValue({ select });
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await getInternalHealth(
      new Request("https://portfolio.test/api/internal/health", {
        headers: { Authorization: "Bearer cron-secret" },
      }),
    );

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ ok: false, status: "degraded" });
    consoleError.mockRestore();
  });

  it("reports degraded when the database check times out", async () => {
    const abortSignal = jest.fn().mockRejectedValue(
      new DOMException("The operation was aborted due to timeout", "TimeoutError"),
    );
    const limit = jest.fn().mockReturnValue({ abortSignal });
    (supabase.from as jest.Mock).mockReturnValue({ select: jest.fn().mockReturnValue({ limit }) });
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await getInternalHealth(
      new Request("https://portfolio.test/api/internal/health", {
        headers: { Authorization: "Bearer cron-secret" },
      }),
    );

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ ok: false, status: "degraded" });
    consoleError.mockRestore();
  });

  it.each([
    ["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"],
    ["SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"],
  ])("needs %s or %s in production", async (serverName, publicName) => {
    const env = process.env as Record<string, string | undefined>;
    const names = [
      "NODE_ENV", "CONTACT_TO", "CV_STORAGE_BUCKET", "CV_STORAGE_OBJECT", "SMTP_HOST",
      "SMTP_PASS", "SMTP_USER", "SUPABASE_SECRET_KEY", "SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY",
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "RATE_LIMIT_PEPPER",
      "SESSION_COOKIE_SECRET", "CRON_SECRET", "REVALIDATE_SECRET",
    ];
    const original = Object.fromEntries(names.map((name) => [name, env[name]]));
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      env.NODE_ENV = "production";
      for (const name of ["CONTACT_TO", "CV_STORAGE_BUCKET", "CV_STORAGE_OBJECT", "SMTP_HOST", "SMTP_PASS", "SMTP_USER", "SUPABASE_SECRET_KEY", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"]) {
        env[name] = "configured";
      }
      delete env.NEXT_PUBLIC_SUPABASE_URL;
      delete env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      env.RATE_LIMIT_PEPPER = "a".repeat(40);
      env.SESSION_COOKIE_SECRET = "b".repeat(40);
      env.CRON_SECRET = "c".repeat(40);
      env.REVALIDATE_SECRET = "d".repeat(40);

      expect((await getHealth()).status).toBe(200);

      delete env[serverName];
      expect((await getHealth()).status).toBe(503);

      env[publicName] = "configured";
      expect((await getHealth()).status).toBe(200);
    } finally {
      for (const name of names) {
        if (original[name] === undefined) delete env[name];
        else env[name] = original[name];
      }
      consoleError.mockRestore();
    }
  });
});
