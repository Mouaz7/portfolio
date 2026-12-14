/**
 * @jest-environment node
 */

import { clientAddress, clientNetwork } from "@/lib/security/client-address.server";

const originalEnv = { ...process.env };

function request(headers: Record<string, string>) {
  return new Request("http://localhost/api/test", { headers });
}

function setEnv(env: Record<string, string | undefined>) {
  process.env = { ...originalEnv, VERCEL: undefined, NETLIFY: undefined, TRUSTED_PROXY_IP_HEADER: undefined, ...env };
}

describe("clientAddress", () => {
  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("reads only the Vercel header on Vercel", () => {
    setEnv({ VERCEL: "1", NODE_ENV: "production" });
    expect(clientAddress(request({ "x-vercel-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientAddress(request({ "x-real-ip": "203.0.113.8", "x-forwarded-for": "203.0.113.9" }))).toBeNull();
  });

  it("reads only the Netlify header on Netlify", () => {
    setEnv({ NETLIFY: "true", NODE_ENV: "production" });
    expect(clientAddress(request({ "x-nf-client-connection-ip": "2001:db8::1" }))).toBe("2001:db8::1");
    expect(clientAddress(request({ "x-vercel-forwarded-for": "203.0.113.7" }))).toBeNull();
  });

  it("ignores platform headers when the platform environment is not set", () => {
    setEnv({ NODE_ENV: "production" });
    expect(clientAddress(request({
      "x-vercel-forwarded-for": "203.0.113.7",
      "x-nf-client-connection-ip": "203.0.113.8",
      "x-real-ip": "203.0.113.9",
    }))).toBeNull();
  });

  it("uses a configured trusted header, case-insensitively", () => {
    setEnv({ NODE_ENV: "production", TRUSTED_PROXY_IP_HEADER: " CF-Connecting-IP " });
    expect(clientAddress(request({ "cf-connecting-ip": "198.51.100.4" }))).toBe("198.51.100.4");
  });

  it("refuses a configured header name with unsafe characters", () => {
    setEnv({ NODE_ENV: "production", TRUSTED_PROXY_IP_HEADER: "x-ip header" });
    expect(clientAddress(request({ "x-ip": "198.51.100.4" }))).toBeNull();
  });

  it.each(["not-an-ip", "", "999.1.1.1", "203.0.113.7:443"])("rejects the invalid address %p", (value) => {
    setEnv({ VERCEL: "1", NODE_ENV: "production" });
    expect(clientAddress(request({ "x-vercel-forwarded-for": value }))).toBeNull();
  });

  it("falls back to x-real-ip, then loopback, outside production", () => {
    setEnv({ NODE_ENV: "development" });
    expect(clientAddress(request({ "x-real-ip": "192.0.2.5" }))).toBe("192.0.2.5");
    expect(clientAddress(request({}))).toBe("127.0.0.1");
    expect(clientAddress(request({ "x-real-ip": "nope" }))).toBe("127.0.0.1");
  });
});

describe("clientNetwork", () => {
  it("puts every address of one IPv6 /64 in the same bucket", () => {
    expect(clientNetwork("2001:db8:1:2:aaaa::1")).toBe("2001:db8:1:2::/64");
    expect(clientNetwork("2001:0db8:0001:0002:ffff:1:2:3")).toBe("2001:db8:1:2::/64");
    expect(clientNetwork("2001:db8:1:3::1")).toBe("2001:db8:1:3::/64");
  });

  it("keeps IPv4 and IPv4-mapped addresses as one client", () => {
    expect(clientNetwork("192.0.2.5")).toBe("192.0.2.5");
    expect(clientNetwork("::ffff:192.0.2.5")).toBe("192.0.2.5");
  });
});
