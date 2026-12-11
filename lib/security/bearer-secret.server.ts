import "server-only";
import crypto from "crypto";

// Kept apart from request-protection so routes that only check a bearer
// secret do not load the Supabase admin client.

function secretDigest(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function safeSecretEqual(left: string, right: string): boolean {
  return crypto.timingSafeEqual(secretDigest(left), secretDigest(right));
}

export function hasValidBearerSecret(
  request: Request,
  configuredSecrets: readonly (string | null | undefined)[],
): boolean {
  const authorization = request.headers.get("authorization") ?? "";
  const match = /^Bearer ([^\s]+)$/i.exec(authorization);
  if (!match) return false;

  const token = match[1];
  return configuredSecrets.some((configuredSecret) => {
    const secret = configuredSecret?.trim();
    return secret ? safeSecretEqual(token, secret) : false;
  });
}
