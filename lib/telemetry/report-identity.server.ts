import "server-only";
import crypto from "node:crypto";
import { clientAddress, clientNetwork } from "@/lib/security/client-address.server";

// A random key that only exists in this server instance's memory: the hashed
// identities cannot be linked to an address, across instances or later.
const instanceKey = crypto.randomBytes(32);

/**
 * Rate-limit identity for anonymous reports: a keyed hash of the visitor's
 * address (IPv6 reduced to its /64), or one shared bucket when the address is
 * unknown. Needs no database, cookie or configured secret.
 */
export function reportClientKey(req: Request): string {
  const address = clientAddress(req);
  if (!address) return "unknown";
  const network = clientNetwork(address);
  return crypto.createHmac("sha256", instanceKey).update(network).digest("base64url");
}
