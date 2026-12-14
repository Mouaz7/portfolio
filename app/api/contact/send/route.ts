import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/backend/supabaseAdminClient";
import { validateContactFileBytes } from "@/lib/contact/file-signature.server";
import {
  CONTACT_MAX_FILES,
  CONTACT_MAX_TOTAL_BYTES,
  sanitizeAttachmentName,
} from "@/lib/contact/file-policy";
import { sendContactMail } from "@/lib/contact/mailer";
import { scanAttachment } from "@/lib/contact/malware-scanner.server";
import { verifySubmissionToken } from "@/lib/contact/submission-token.server";
import {
  CONTACT_SUBMISSION_TABLE,
  CONTACT_UPLOADS_BUCKET,
  ContactSubmissionError,
  markClaimFailed,
  pendingSubmission,
  recordScanStatus,
  submissionUploads,
  validateStorageManifest,
} from "@/lib/contact/submissions.server";
import {
  acquireConcurrency,
  identifyApiRequest,
  readLimitedJson,
  releaseProtection,
  RequestBodyError,
  secureResponse,
} from "@/lib/security/request-protection";
import { isCrossSiteRequest } from "@/lib/security/fetch-site";
import { logServerError } from "@/lib/security/safe-logger.server";

// The send lease must outlive the request, or a third send could start while
// two are still running. No slow step starts after the request deadline (40 s),
// so the longest run is the deadline plus one step: an attachment (download
// and status update 10 s each with the admin client timeout, scan at most
// 15 s) or SMTP (about 40 s), then the status update, cleanup and release.
// That is under 110 s; the lease adds a margin.
const SEND_LEASE_SECONDS = 120;

class SendDeadlineError extends ContactSubmissionError {
  constructor() {
    super(503, "The message could not be sent in time.", "send_timeout");
  }
}

function ensureBeforeDeadline(deadline: number) {
  if (Date.now() > deadline) throw new SendDeadlineError();
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ ok: false, error: "Forbidden." }, { status: 403 });
  }
  const securityContext = identifyApiRequest(req);
  let cleanupPaths: string[] = [];
  let submissionId = "";
  let claimed = false;

  try {
    const body = await readLimitedJson(req, 4 * 1024);
    // The handle from /api/contact/prepare is checked before any database
    // work. One signed for another session (or not by this server) gets the
    // same answer as a submission that does not exist.
    const token = verifySubmissionToken(body.submissionId, securityContext.sessionHash);
    if (token.status === "malformed") {
      throw new ContactSubmissionError(400, "Invalid submission.");
    }
    if (token.status === "forged") {
      throw new ContactSubmissionError(404, "Submission not found.", "submission_not_found");
    }
    submissionId = token.submissionId;

    // Take the lease before any database or storage work, so a burst of
    // requests is turned away before it costs queries.
    if (!(await acquireConcurrency(securityContext, "contact_send", 2, SEND_LEASE_SECONDS))) {
      return secureResponse(
        NextResponse.json(
          { ok: false, error: "Service is busy.", code: "busy" },
          { status: 503 },
        ),
        securityContext,
      );
    }

    await pendingSubmission(submissionId, securityContext.sessionHash);
    const uploads = await submissionUploads(submissionId);
    const storage = supabaseAdmin.storage.from(CONTACT_UPLOADS_BUCKET);
    const { data: objectData, error: listError } = await storage.list(
      submissionId,
      { limit: CONTACT_MAX_FILES + 1 },
    );
    if (listError) throw listError;
    validateStorageManifest(
      submissionId,
      uploads,
      objectData ?? [],
    );

    const { data: claimData, error: claimError } = await supabaseAdmin.rpc(
      "claim_contact_submission",
      {
        p_session_hash: securityContext.sessionHash,
        p_submission_id: submissionId,
      },
    );
    if (claimError) throw claimError;
    const submission = claimData?.[0];
    if (!submission) {
      throw new ContactSubmissionError(404, "Submission not found.");
    }
    claimed = true;
    cleanupPaths = uploads.map((upload) => upload.object_path);

    const attachments: Array<{ data: Buffer; name: string; type: string }> = [];
    let downloadedTotal = 0;
    for (const upload of uploads) {
      ensureBeforeDeadline(securityContext.deadline);
      const { data, error } = await storage.download(upload.object_path);
      if (error || !data) throw error ?? new Error("Attachment missing");
      const buffer = Buffer.from(await data.arrayBuffer());
      downloadedTotal += buffer.length;
      if (downloadedTotal > CONTACT_MAX_TOTAL_BYTES) {
        throw new ContactSubmissionError(400, "Invalid attachments.", "attachment_invalid");
      }
      const metadata = {
        name: upload.original_name,
        size: Number(upload.declared_size),
        type: upload.declared_mime,
      };
      if (!validateContactFileBytes(metadata, buffer)) {
        throw new ContactSubmissionError(400, "Invalid attachments.", "attachment_invalid");
      }

      const scan = await scanAttachment({
        data: buffer,
        mediaType: upload.declared_mime,
        name: sanitizeAttachmentName(upload.original_name),
      });
      await recordScanStatus(upload.id, scan.status);
      if (scan.status === "infected") {
        throw new ContactSubmissionError(
          422,
          "An attachment could not be accepted.",
          "attachment_infected",
          "infected",
        );
      }
      if (scan.status !== "clean") {
        throw new ContactSubmissionError(
          503,
          "Attachment scanning is temporarily unavailable.",
          "attachment_scan_failed",
          "scan_failed",
        );
      }
      attachments.push({
        data: buffer,
        name: sanitizeAttachmentName(upload.original_name),
        type: upload.declared_mime,
      });
    }

    ensureBeforeDeadline(securityContext.deadline);
    await sendContactMail({
      attachments,
      email: submission.email,
      message: submission.message,
      name: submission.name,
    });
    const { error: updateError } = await supabaseAdmin
      .from(CONTACT_SUBMISSION_TABLE)
      .update({
        sent_at: new Date().toISOString(),
        status: "sent",
      })
      .eq("id", submissionId)
      .eq("status", "sending");
    if (updateError) throw updateError;

    return secureResponse(NextResponse.json({ ok: true }), securityContext);
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return secureResponse(
        NextResponse.json(
          {
            ok: false,
            error: "Invalid request body.",
            code: error.code,
          },
          { status: error.status },
        ),
        securityContext,
      );
    }
    if (error instanceof ContactSubmissionError) {
      if (claimed && submissionId) await markClaimFailed(submissionId);
      return secureResponse(
        NextResponse.json(
          {
            ok: false,
            error: error.publicMessage,
            ...(error.code ? { code: error.code } : {}),
            ...(error.attachmentStatus
              ? { attachmentStatus: error.attachmentStatus }
              : {}),
          },
          { status: error.status },
        ),
        securityContext,
      );
    }

    logServerError("api.contact.send.failed", error, {
      route: "/api/contact/send",
    });
    if (claimed && submissionId) await markClaimFailed(submissionId);
    return secureResponse(
      NextResponse.json(
        { ok: false, error: "Server error." },
        { status: 500 },
      ),
      securityContext,
    );
  } finally {
    if (claimed && cleanupPaths.length > 0) {
      const { error } = await supabaseAdmin.storage
        .from(CONTACT_UPLOADS_BUCKET)
        .remove(cleanupPaths);
      if (error) {
        logServerError("api.contact.send.cleanup_failed", error, {
          route: "/api/contact/send",
        });
      }
    }
    await releaseProtection(securityContext);
  }
}
