// Turns an error from the project sync script into a log-safe summary. GitHub
// errors are Error instances; Supabase returns plain objects with code, message,
// details and hint. Token-like text is masked and the message is shortened.

const MAX_MESSAGE_LENGTH = 300;
const SECRET_PATTERNS = [
  /\bBearer\s+\S+/gi,
  /\b(?:gh[pousr]|github_pat|sb_secret|sb_publishable|sk_live|sk_test)_[A-Za-z0-9_-]{8,}/g,
  /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,
] as const;

export type SyncErrorDetails = {
  code: string;
  message: string;
};

function maskSecrets(text: string) {
  return SECRET_PATTERNS.reduce((masked, pattern) => masked.replace(pattern, "[redacted]"), text);
}

function cleanText(value: unknown) {
  if (typeof value !== "string") return "";
  return maskSecrets(value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim()).slice(0, MAX_MESSAGE_LENGTH);
}

export function describeSyncError(error: unknown): SyncErrorDetails {
  if (!error || typeof error !== "object") {
    return { code: "unknown_error", message: cleanText(String(error ?? "")) };
  }

  const candidate = error as { code?: unknown; name?: unknown; message?: unknown; details?: unknown };
  const code = cleanText(candidate.code) || cleanText(candidate.name) || "unknown_error";
  const parts = [cleanText(candidate.message), cleanText(candidate.details)].filter(Boolean);
  return { code, message: parts.join(": ").slice(0, MAX_MESSAGE_LENGTH) };
}
