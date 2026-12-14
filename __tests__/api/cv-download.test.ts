/**
 * @jest-environment node
 */

import { GET, HEAD } from "@/app/api/cv/route";
import { supabaseAdmin } from "@/lib/backend/supabaseAdminClient";

jest.mock("@/lib/backend/supabaseAdminClient", () => ({
  supabaseAdmin: {
    storage: {
      from: jest.fn(),
    },
  },
}));

const storageFrom = supabaseAdmin.storage.from as jest.Mock;
const list = jest.fn();
const download = jest.fn();
const UPDATED_AT = "2026-08-28T10:30:00.000Z";

function cvRequest(headers?: HeadersInit) {
  return new Request("https://portfolio.test/api/cv", { headers });
}

describe("/api/cv", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.CV_STORAGE_BUCKET = "private-cv";
    process.env.CV_STORAGE_OBJECT = "cv/Cv .pdf";
    list.mockResolvedValue({
      data: [{
        name: "Cv .pdf",
        updated_at: UPDATED_AT,
      }],
      error: null,
    });
    download.mockResolvedValue({
      data: new Blob(["%PDF-1.7\nprivate storage cv"], {
        type: "application/pdf",
      }),
      error: null,
    });
    storageFrom.mockReturnValue({ download, list });
  });

  it("downloads only the configured private Storage object", async () => {
    const response = await GET(cvRequest());

    expect(response.status).toBe(200);
    expect(storageFrom).toHaveBeenCalledWith("private-cv");
    expect(list).toHaveBeenCalledWith("cv", {
      limit: 2,
      search: "Cv .pdf",
    });
    expect(download).toHaveBeenCalledWith("cv/Cv .pdf");
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toBe(
      'attachment; filename="Mouaz-Naji-CV.pdf"',
    );
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    );
    expect(response.headers.get("ETag")).toMatch(/^"[A-Za-z0-9_-]{43}"$/);
    expect(response.headers.get("Last-Modified")).toBe(
      new Date(UPDATED_AT).toUTCString(),
    );
  });

  it("uses the current private object when no path is configured", async () => {
    delete process.env.CV_STORAGE_OBJECT;

    const response = await GET(cvRequest());

    expect(response.status).toBe(200);
    expect(download).toHaveBeenCalledWith("cv/Cv .pdf");
  });

  it("returns 304 for matching ETag and Last-Modified validators without downloading", async () => {
    const initial = await GET(cvRequest());
    const etag = initial.headers.get("ETag")!;
    download.mockClear();

    const byEtag = await GET(cvRequest({ "If-None-Match": etag }));
    expect(byEtag.status).toBe(304);
    expect(byEtag.headers.get("ETag")).toBe(etag);
    expect(byEtag.headers.get("Last-Modified")).toBe(new Date(UPDATED_AT).toUTCString());

    const byDate = await GET(cvRequest({
      "If-Modified-Since": new Date(UPDATED_AT).toUTCString(),
    }));
    expect(byDate.status).toBe(304);
    expect(download).not.toHaveBeenCalled();
  });

  it("derives the validator from Storage metadata so a new version is downloaded", async () => {
    list.mockResolvedValue({
      data: [{
        name: "Cv .pdf",
        updated_at: UPDATED_AT,
        metadata: { eTag: '"storage-v1"', size: 27 },
      }],
      error: null,
    });
    const first = await GET(cvRequest());
    const etag = first.headers.get("ETag")!;
    expect(etag).toMatch(/^"[A-Za-z0-9_-]{43}"$/);

    download.mockClear();
    const unchanged = await GET(cvRequest({ "If-None-Match": etag }));
    expect(unchanged.status).toBe(304);
    expect(download).not.toHaveBeenCalled();

    list.mockResolvedValue({
      data: [{
        name: "Cv .pdf",
        updated_at: UPDATED_AT,
        metadata: { eTag: '"storage-v2"', size: 27 },
      }],
      error: null,
    });
    const replaced = await GET(cvRequest({ "If-None-Match": etag }));
    expect(replaced.status).toBe(200);
    expect(replaced.headers.get("ETag")).not.toBe(etag);
    expect(download).toHaveBeenCalledWith("cv/Cv .pdf");
  });

  it("gives If-None-Match precedence over If-Modified-Since", async () => {
    const response = await GET(cvRequest({
      "If-None-Match": '"different"',
      "If-Modified-Since": new Date(UPDATED_AT).toUTCString(),
    }));

    expect(response.status).toBe(200);
  });

  it("answers a Storage object with a spoofed PDF body with 500", async () => {
    download.mockResolvedValue({
      data: new Blob(["not a pdf"], { type: "application/pdf" }),
      error: null,
    });
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await GET(cvRequest());

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: "File is not a PDF" });
    consoleError.mockRestore();
  });

  it("returns 404 when the configured version is absent", async () => {
    list.mockResolvedValue({ data: [], error: null });

    const response = await GET(cvRequest());

    expect(response.status).toBe(404);
    expect(download).not.toHaveBeenCalled();
  });
  it("answers 500 when the listed object cannot be downloaded or read", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);

    download.mockResolvedValueOnce({ data: null, error: null });
    expect((await GET(cvRequest())).status).toBe(500);

    download.mockResolvedValueOnce({ data: null, error: { name: "StorageUnknownError" } });
    expect((await GET(cvRequest())).status).toBe(500);

    download.mockResolvedValueOnce({
      data: { arrayBuffer: () => Promise.reject(new Error("stream aborted")) },
      error: null,
    });
    const unreadable = await GET(cvRequest());
    expect(unreadable.status).toBe(500);
    await expect(unreadable.json()).resolves.toEqual({ error: "Failed to fetch CV from storage" });

    consoleError.mockRestore();
  });

  describe("HEAD", () => {
    function headRequest(headers?: HeadersInit) {
      return new Request("https://portfolio.test/api/cv", { method: "HEAD", headers });
    }

    it("answers from Storage metadata without downloading the PDF", async () => {
      const response = await HEAD(headRequest());

      expect(response.status).toBe(200);
      expect(list).toHaveBeenCalledTimes(1);
      expect(download).not.toHaveBeenCalled();
      expect(response.body).toBeNull();
      expect(response.headers.get("Content-Type")).toBe("application/pdf");
      expect(response.headers.get("ETag")).toMatch(/^"[A-Za-z0-9_-]{43}"$/);
      expect(response.headers.get("Last-Modified")).toBe(new Date(UPDATED_AT).toUTCString());
    });

    it("uses the same validator as GET", async () => {
      const etag = (await GET(cvRequest())).headers.get("ETag")!;
      download.mockClear();

      expect((await HEAD(headRequest())).headers.get("ETag")).toBe(etag);
      const notModified = await HEAD(headRequest({ "If-None-Match": etag }));
      expect(notModified.status).toBe(304);
      expect(download).not.toHaveBeenCalled();
    });

    it("returns 404 without a body when the CV is missing", async () => {
      list.mockResolvedValue({ data: [], error: null });

      const response = await HEAD(headRequest());

      expect(response.status).toBe(404);
      expect(response.body).toBeNull();
      expect(download).not.toHaveBeenCalled();
    });

    it("returns 500 without a body when Storage fails", async () => {
      list.mockResolvedValue({ data: null, error: { name: "StorageApiError", status: 500 } });
      const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);

      const response = await HEAD(headRequest());

      expect(response.status).toBe(500);
      expect(response.body).toBeNull();
      consoleError.mockRestore();
    });
  });
});
