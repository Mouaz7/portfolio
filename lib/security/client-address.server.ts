import "server-only";
import { isIP, isIPv4, isIPv6 } from "node:net";

function firstValidAddress(value: string | null): string | null {
  const address = value?.split(",", 1)[0]?.trim() ?? "";
  return isIP(address) ? address : null;
}

/**
 * The visitor's address from the hosting platform's trusted header, or null
 * when it is unknown. Client-supplied forwarding headers are never trusted in
 * production.
 */
export function clientAddress(req: Request): string | null {
  // Only the platform's own environment decides this: headers such as
  // x-vercel-id can be sent by anyone when the app is hosted elsewhere.
  if (process.env.VERCEL === "1") {
    return firstValidAddress(req.headers.get("x-vercel-forwarded-for"));
  }

  if (process.env.NETLIFY === "true") {
    return firstValidAddress(req.headers.get("x-nf-client-connection-ip"));
  }

  const configuredHeader = process.env.TRUSTED_PROXY_IP_HEADER?.trim().toLowerCase();
  if (configuredHeader && /^[a-z0-9-]{1,64}$/.test(configuredHeader)) {
    return firstValidAddress(req.headers.get(configuredHeader));
  }

  return process.env.NODE_ENV === "production"
    ? null
    : firstValidAddress(req.headers.get("x-real-ip")) ?? "127.0.0.1";
}

/** The first 64 bits of an IPv6 address: one household or phone, not one of its many addresses. */
function ipv6Prefix(address: string) {
  const [head, tail = ""] = address.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = address.includes("::")
    ? [...left, ...Array(Math.max(8 - left.length - right.length, 0)).fill("0"), ...right]
    : left;
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":");
}

/**
 * The network a visitor's address belongs to, for rate limiting. IPv6 is
 * reduced to its /64: one host is handed a whole /64 and could otherwise
 * rotate through fresh addresses to get a fresh quota for every request.
 * IPv4-mapped IPv6 (::ffff:a.b.c.d) is one IPv4 client.
 */
export function clientNetwork(address: string): string {
  const mapped = address.toLowerCase().match(/^::ffff:(.+)$/)?.[1];
  const plain = mapped && isIPv4(mapped) ? mapped : address;
  return isIPv6(plain) ? `${ipv6Prefix(plain)}::/64` : plain;
}
