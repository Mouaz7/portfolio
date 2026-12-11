/**
 * @jest-environment jsdom
 */

import { fetchWithTurnstile } from "@/lib/security/turnstile-client";

class TestHeaders {
  private readonly values = new Map<string, string>();

  constructor(init?: HeadersInit) {
    if (init instanceof TestHeaders) {
      for (const [key, value] of init.values) this.values.set(key, value);
    } else if (Array.isArray(init)) {
      for (const [key, value] of init) this.set(key, value);
    } else if (init) {
      for (const [key, value] of Object.entries(init)) this.set(key, value);
    }
  }

  get(name: string) { return this.values.get(name.toLowerCase()) ?? null; }
  set(name: string, value: string) { this.values.set(name.toLowerCase(), String(value)); }
}

class TestResponse {
  constructor(private readonly body: string, readonly status: number) {}
  clone() { return new TestResponse(this.body, this.status); }
  async json() { return JSON.parse(this.body); }
}

const testResponse = (body: string, status: number) => new TestResponse(body, status) as unknown as Response;

describe("lazy Turnstile client", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    Object.defineProperty(globalThis, "Headers", { configurable: true, value: TestHeaders, writable: true });
    Object.defineProperty(globalThis, "fetch", { configurable: true, value: jest.fn(), writable: true });
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    delete window.turnstile;
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "test-site-key";
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("returns ordinary responses without loading Turnstile", async () => {
    const fetchMock = jest.mocked(global.fetch).mockResolvedValue(testResponse("ok", 200));
    const response = await fetchWithTurnstile("/api/test", { method: "POST" }, "contact");
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(document.querySelector("script[data-portfolio-turnstile]")).toBeNull();
  });

  it("does not retry unrelated 428 responses", async () => {
    const fetchMock = jest.mocked(global.fetch).mockResolvedValue(testResponse(JSON.stringify({ code: "other" }), 428));
    await fetchWithTurnstile("/api/test", {}, "contact");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("executes interaction-only Turnstile and retries exactly once", async () => {
    let options: { callback: (token: string) => void } | undefined;
    window.turnstile = {
      render: jest.fn((_container, nextOptions) => { options = nextOptions; return "widget-1"; }),
      execute: jest.fn(() => options?.callback("verified-token")),
      remove: jest.fn(),
    };
    const fetchMock = jest.mocked(global.fetch)
      .mockResolvedValueOnce(testResponse(JSON.stringify({ code: "captcha_required" }), 428))
      .mockResolvedValueOnce(testResponse("ok", 200));

    const response = await fetchWithTurnstile("/api/test", { headers: { "Content-Type": "application/json" } }, "contact");
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const retry = fetchMock.mock.calls[1][1]!;
    expect(new Headers(retry.headers).get("X-Turnstile-Token")).toBe("verified-token");
    expect(window.turnstile.render).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({ action: "contact", execution: "execute", sitekey: "test-site-key", appearance: "interaction-only" }));
    expect(document.body.children).toHaveLength(0);
  });

  it("fails safely when Turnstile is not configured", async () => {
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    jest.mocked(global.fetch).mockResolvedValue(testResponse(JSON.stringify({ code: "captcha_required" }), 428));
    await expect(fetchWithTurnstile("/api/test", {}, "contact")).rejects.toThrow("not configured");
  });

  it("stops a challenge that never calls back instead of loading forever", async () => {
    jest.useFakeTimers();
    window.turnstile = {
      render: jest.fn(() => "stuck-widget"),
      execute: jest.fn(),
      remove: jest.fn(),
    };
    jest.mocked(global.fetch).mockResolvedValue(
      testResponse(JSON.stringify({ code: "captcha_required" }), 428),
    );

    const request = fetchWithTurnstile("/api/test", {}, "contact");
    const rejection = expect(request).rejects.toThrow("verification timed out");
    await jest.advanceTimersByTimeAsync(10_000);

    await rejection;
    expect(window.turnstile.remove).toHaveBeenCalledWith("stuck-widget");
    expect(document.body.children).toHaveLength(0);
  });

  // The script loader keeps module state, so each loader test gets a fresh copy.
  type TurnstileClient = { fetchWithTurnstile: typeof fetchWithTurnstile };

  function freshClient(): TurnstileClient {
    let client: TurnstileClient | undefined;
    jest.isolateModules(() => {
      client = jest.requireActual<TurnstileClient>("@/lib/security/turnstile-client");
    });
    return client!;
  }

  async function waitForScript(): Promise<HTMLScriptElement> {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const script = document.querySelector<HTMLScriptElement>("script[data-portfolio-turnstile]");
      if (script) return script;
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    throw new Error("Turnstile script was not added");
  }

  const captchaRequired = () => testResponse(JSON.stringify({ code: "captcha_required" }), 428);

  function installTurnstileOnLoad(token = "loaded-token") {
    let options: { callback: (token: string) => void } | undefined;
    window.turnstile = {
      render: jest.fn((_container, nextOptions) => { options = nextOptions; return "widget-2"; }),
      execute: jest.fn(() => options?.callback(token)),
      remove: jest.fn(),
    };
  }

  it("loads the Turnstile script once and uses it after it loads", async () => {
    const { fetchWithTurnstile: run } = freshClient();
    jest.mocked(global.fetch)
      .mockResolvedValueOnce(captchaRequired())
      .mockResolvedValueOnce(testResponse("ok", 200));

    const request = run("/api/test", {}, "contact");
    const script = await waitForScript();
    expect(script.src).toBe("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
    installTurnstileOnLoad();
    script.dispatchEvent(new Event("load"));

    await expect(request).resolves.toMatchObject({ status: 200 });
    expect(document.querySelectorAll("script[data-portfolio-turnstile]")).toHaveLength(1);
  });

  it("waits for a script that is already on the page", async () => {
    const { fetchWithTurnstile: run } = freshClient();
    const existing = document.createElement("script");
    existing.dataset.portfolioTurnstile = "true";
    document.head.appendChild(existing);
    jest.mocked(global.fetch)
      .mockResolvedValueOnce(captchaRequired())
      .mockResolvedValueOnce(testResponse("ok", 200));

    const request = run("/api/test", {}, "contact");
    for (let tick = 0; tick < 5; tick += 1) await new Promise((resolve) => setTimeout(resolve, 0));
    installTurnstileOnLoad();
    existing.dispatchEvent(new Event("load"));

    await expect(request).resolves.toMatchObject({ status: 200 });
    expect(document.querySelectorAll("script[data-portfolio-turnstile]")).toHaveLength(1);
  });

  it("removes a script that failed to load and lets a later call retry", async () => {
    const { fetchWithTurnstile: run } = freshClient();
    jest.mocked(global.fetch).mockResolvedValue(captchaRequired());

    const first = run("/api/test", {}, "contact");
    (await waitForScript()).dispatchEvent(new Event("error"));
    await expect(first).rejects.toThrow("failed to load");
    expect(document.querySelector("script[data-portfolio-turnstile]")).toBeNull();

    const second = run("/api/test", {}, "contact");
    (await waitForScript()).dispatchEvent(new Event("error"));
    await expect(second).rejects.toThrow("failed to load");
  });

  it("gives up when the script never loads", async () => {
    jest.useFakeTimers();
    const { fetchWithTurnstile: run } = freshClient();
    jest.mocked(global.fetch).mockResolvedValue(captchaRequired());

    const request = run("/api/test", {}, "contact");
    const rejection = expect(request).rejects.toThrow("loading timed out");
    await jest.advanceTimersByTimeAsync(8_000);
    await rejection;
    expect(document.querySelector("script[data-portfolio-turnstile]")).toBeNull();
  });

  it("rejects when Cloudflare reports a verification error", async () => {
    let options: { "error-callback": () => void } | undefined;
    window.turnstile = {
      render: jest.fn((_container, nextOptions) => { options = nextOptions; return "widget-3"; }),
      execute: jest.fn(() => options?.["error-callback"]()),
      remove: jest.fn(),
    };
    jest.mocked(global.fetch).mockResolvedValue(captchaRequired());

    await expect(fetchWithTurnstile("/api/test", {}, "contact")).rejects.toThrow("verification failed");
    expect(window.turnstile.remove).toHaveBeenCalledWith("widget-3");
    expect(document.body.children).toHaveLength(0);
  });

  it("shows an interactive challenge and gives the visitor more time", async () => {
    jest.useFakeTimers();
    type Options = {
      callback: (token: string) => void;
      "before-interactive-callback": () => void;
      "after-interactive-callback": () => void;
    };
    let options: Options | undefined;
    window.turnstile = {
      render: jest.fn((_container, nextOptions) => { options = nextOptions as Options; return "widget-4"; }),
      execute: jest.fn(() => options?.["before-interactive-callback"]()),
      remove: jest.fn(),
    };
    jest.mocked(global.fetch)
      .mockResolvedValueOnce(captchaRequired())
      .mockResolvedValueOnce(testResponse("ok", 200));

    const request = fetchWithTurnstile("/api/test", {}, "contact");
    await jest.advanceTimersByTimeAsync(0);
    const container = document.body.lastElementChild as HTMLElement;
    expect(container.getAttribute("aria-hidden")).toBeNull();
    expect(container.style.opacity).toBe("1");
    expect(container.style.left).toBe("50%");

    // Past the 10 s silent limit, the visitor still has time to solve it.
    await jest.advanceTimersByTimeAsync(30_000);
    options!["after-interactive-callback"]();
    expect(container.getAttribute("aria-hidden")).toBe("true");
    options!.callback("solved-token");

    await expect(request).resolves.toMatchObject({ status: 200 });
    expect(document.body.children).toHaveLength(0);
  });
});
