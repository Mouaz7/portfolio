import "server-only";
import crypto from "crypto";
import { securitySecret } from "@/lib/security/production-config";

// The handle that /api/contact/prepare gives the browser for one submission:
// `<submissionId>.<mac>`, where the MAC binds the id to the session that
// prepared it. /api/contact/send checks it before any database work, so a
// guessed or replayed id from another session costs no queries.

const TOKEN_PATTERN = /^([a-f0-9-]{36})\.([A-Za-z0-9_-]{43})$/i;

function submissionMac(submissionId: string, sessionHash: string): string {
  return crypto
    .createHmac("sha256", securitySecret("SESSION_COOKIE_SECRET"))
    .update(`${submissionId}|${sessionHash}`)
    .digest("base64url");
}

export function signSubmissionToken(submissionId: string, sessionHash: string): string {
  return `${submissionId}.${submissionMac(submissionId, sessionHash)}`;
}

export type SubmissionTokenResult =
  | { status: "valid"; submissionId: string }
  | { status: "malformed" }
  | { status: "forged" };

/** The submission id when the token was signed for this session. */
export function verifySubmissionToken(
  token: unknown,
  sessionHash: string,
): SubmissionTokenResult {
  const match = typeof token === "string" ? TOKEN_PATTERN.exec(token) : null;
  if (!match) return { status: "malformed" };
  const [, submissionId, mac] = match;
  const expected = Buffer.from(submissionMac(submissionId, sessionHash));
  const actual = Buffer.from(mac);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected)
    ? { status: "valid", submissionId }
    : { status: "forged" };
}
