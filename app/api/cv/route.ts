import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/backend/supabaseAdminClient";
import { logServerError, safeLog } from "@/lib/security/safe-logger.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const CACHE_CONTROL = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";
const DOWNLOAD_FILENAME = "Mouaz-Naji-CV.pdf";

function storageLocation() {
  return {
    bucket: process.env.CV_STORAGE_BUCKET?.trim() || "private-cv",
    objectPath:
      process.env.CV_STORAGE_OBJECT?.trim()
      || "cv/Cv .pdf",
  };
}

function hasPdfSignature(buffer: Buffer): boolean {
  return buffer.length >= 5
    && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

type StoredObjectVersion = {
  updated_at: string;
  metadata?: { eTag?: unknown; size?: unknown } | null;
};

/**
 * Validator derived from Storage list() metadata, so a revalidation can be
 * answered with 304 without downloading the object. Storage's own eTag is
 * preferred; updated_at + size identifies the version when it is absent. The
 * source is hashed to give a stable, opaque, correctly quoted header value.
 */
function metadataEtag(objectPath: string, object: StoredObjectVersion): string {
  const storageEtag = typeof object.metadata?.eTag === "string"
    ? object.metadata.eTag.trim()
    : "";
  const version = storageEtag
    || `${object.updated_at}:${String(object.metadata?.size ?? "")}`;
  const digest = crypto
    .createHash("sha256")
    .update(`${objectPath}\n${version}`)
    .digest("base64url");
  return `"${digest}"`;
}

function matchesEtag(header: string | null, etag: string): boolean {
  return header?.split(",").some((candidate) => {
    const normalized = candidate.trim();
    return normalized === "*" || normalized === etag;
  }) ?? false;
}

function notModifiedSince(header: string | null, lastModified: Date): boolean {
  if (!header) return false;
  const timestamp = Date.parse(header);
  // Last-Modified is sent with whole seconds, so compare at that precision.
  return Number.isFinite(timestamp)
    && Math.floor(lastModified.getTime() / 1000) * 1000 <= timestamp;
}

function responseHeaders(etag: string, lastModified: Date) {
  return {
    "Cache-Control": CACHE_CONTROL,
    "Content-Disposition": `attachment; filename="${DOWNLOAD_FILENAME}"`,
    "Content-Type": "application/pdf",
    ETag: etag,
    "Last-Modified": lastModified.toUTCString(),
  };
}

type ResolvedCv = {
  storage: ReturnType<typeof supabaseAdmin.storage.from>;
  objectPath: string;
  headers: ReturnType<typeof responseHeaders>;
};

/**
 * Looks the CV up with Storage list() and answers what metadata alone can:
 * 404 when it is missing and 304 when the client's validators still match.
 * Otherwise returns what GET needs to download the object.
 */
async function resolveCv(request: Request): Promise<NextResponse | ResolvedCv> {
  const { bucket, objectPath } = storageLocation();
  const separator = objectPath.lastIndexOf("/");
  const directory = separator >= 0 ? objectPath.slice(0, separator) : "";
  const filename = separator >= 0
    ? objectPath.slice(separator + 1)
    : objectPath;
  const storage = supabaseAdmin.storage.from(bucket);
  const { data: objects, error: listError } = await storage.list(directory, {
    limit: 2,
    search: filename,
  });
  if (listError) throw listError;
  const metadata = objects?.find((object) => object.name === filename);
  if (!metadata?.updated_at) {
    return NextResponse.json({ error: "CV file not found" }, { status: 404 });
  }

  const lastModified = new Date(metadata.updated_at);
  if (!Number.isFinite(lastModified.getTime())) {
    throw new Error("CV storage metadata has an invalid updated_at value");
  }
  const etag = metadataEtag(objectPath, {
    updated_at: metadata.updated_at,
    metadata: metadata.metadata,
  });
  const headers = responseHeaders(etag, lastModified);
  const ifNoneMatch = request.headers.get("if-none-match");
  const isNotModified = matchesEtag(ifNoneMatch, etag)
    || (!ifNoneMatch
      && notModifiedSince(
        request.headers.get("if-modified-since"),
        lastModified,
      ));
  if (isNotModified) {
    return new NextResponse(null, { status: 304, headers });
  }

  return { storage, objectPath, headers };
}

function storageFailure(error: unknown) {
  logServerError("api.cv.storage_failed", error, { route: "/api/cv" });
  return NextResponse.json(
    { error: "Failed to fetch CV from storage" },
    { status: 500 },
  );
}

export async function GET(request: Request) {
  try {
    const resolved = await resolveCv(request);
    if (resolved instanceof NextResponse) return resolved;
    const { storage, objectPath, headers } = resolved;

    const { data, error } = await storage.download(objectPath);
    if (error) throw error;
    // list() found the object, so a download without a body is a storage
    // fault, not a missing file.
    if (!data) throw new Error("CV download returned no data");

    const buffer = Buffer.from(await data.arrayBuffer());
    if (!hasPdfSignature(buffer)) {
      // The stored file is broken; the request itself was fine.
      safeLog("error", "api.cv.invalid_signature", {
        code: "invalid_pdf_signature",
        route: "/api/cv",
      });
      return NextResponse.json({ error: "File is not a PDF" }, { status: 500 });
    }

    const body = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength,
    ) as ArrayBuffer;
    return new NextResponse(body, {
      status: 200,
      headers: {
        ...headers,
        "Content-Length": buffer.length.toString(),
      },
    });
  } catch (error) {
    return storageFailure(error);
  }
}

/**
 * The CV button checks availability with HEAD before an in-app browser
 * navigates. The Storage metadata answers that, so the PDF is not downloaded.
 */
export async function HEAD(request: Request) {
  try {
    const resolved = await resolveCv(request);
    if (resolved instanceof NextResponse) {
      return new NextResponse(null, { status: resolved.status, headers: resolved.headers });
    }
    return new NextResponse(null, { status: 200, headers: resolved.headers });
  } catch (error) {
    const response = storageFailure(error);
    return new NextResponse(null, { status: response.status, headers: response.headers });
  }
}
