/**
 * @jest-environment node
 */

import { fetchWithTimeout } from "@/lib/backend/supabaseAdminClient";

function hangingFetch(_input: unknown, init?: RequestInit): Promise<Response> {
  return new Promise((_, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
  });
}

describe("fetchWithTimeout", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("passes a response through", async () => {
    const response = new Response("ok");
    global.fetch = jest.fn().mockResolvedValue(response);

    await expect(fetchWithTimeout("https://example.supabase.co/rest/v1/x")).resolves.toBe(response);
    const init = (global.fetch as jest.Mock).mock.calls[0][1] as RequestInit;
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("rejects a stalled request with an AbortError, which PostgREST does not retry", async () => {
    global.fetch = jest.fn(hangingFetch);

    await expect(
      fetchWithTimeout("https://example.supabase.co/rest/v1/x", {}, 20),
    ).rejects.toMatchObject({ name: "AbortError", message: "Supabase request timed out" });
  });

  it("keeps the caller's own abort reason", async () => {
    global.fetch = jest.fn(hangingFetch);
    const controller = new AbortController();
    const request = fetchWithTimeout(
      "https://example.supabase.co/rest/v1/x",
      { signal: controller.signal },
      10_000,
    );
    const reason = new Error("caller cancelled");
    controller.abort(reason);

    await expect(request).rejects.toBe(reason);
  });
});
