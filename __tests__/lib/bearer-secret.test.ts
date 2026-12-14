/**
 * @jest-environment node
 */

jest.mock("server-only", () => ({}));

import { hasValidBearerSecret } from "@/lib/security/bearer-secret.server";

function withAuthorization(value?: string) {
  return new Request("https://portfolio.test/api/internal/example", {
    method: "POST",
    headers: value === undefined ? {} : { Authorization: value },
  });
}

describe("hasValidBearerSecret", () => {
  const SECRET = "current-secret-value";

  it("accepts the exact configured secret with a case-insensitive scheme", () => {
    expect(hasValidBearerSecret(withAuthorization(`Bearer ${SECRET}`), [SECRET])).toBe(true);
    expect(hasValidBearerSecret(withAuthorization(`bearer ${SECRET}`), [SECRET])).toBe(true);
    expect(hasValidBearerSecret(withAuthorization(`BEARER ${SECRET}`), [SECRET])).toBe(true);
  });

  it("accepts any of several configured secrets, for rotation", () => {
    const request = withAuthorization("Bearer previous-secret");
    expect(hasValidBearerSecret(request, [SECRET, "previous-secret"])).toBe(true);
  });

  it("trims whitespace around a configured secret", () => {
    expect(hasValidBearerSecret(withAuthorization(`Bearer ${SECRET}`), [`  ${SECRET}\n`])).toBe(true);
  });

  it.each([
    ["no header", undefined],
    ["an empty header", ""],
    ["another scheme", `Basic ${SECRET}`],
    ["a scheme without a token", "Bearer"],
    ["a scheme and a space only", "Bearer "],
    ["two spaces before the token", `Bearer  ${SECRET}`],
    ["an extra word", `Bearer ${SECRET} extra`],
    ["a longer token", `Bearer ${SECRET}x`],
    ["a shorter token", `Bearer ${SECRET.slice(0, -1)}`],
    ["a token in another case", `Bearer ${SECRET.toUpperCase()}`],
  ])("rejects %s", (_label, authorization) => {
    expect(hasValidBearerSecret(withAuthorization(authorization), [SECRET])).toBe(false);
  });

  it.each([
    ["no secrets", []],
    ["an undefined secret", [undefined]],
    ["a null secret", [null]],
    ["an empty secret", [""]],
    ["a whitespace secret", ["   "]],
  ])("never authorizes when there are %s configured", (_label, secrets) => {
    for (const token of ["undefined", "null", "x"]) {
      expect(hasValidBearerSecret(withAuthorization(`Bearer ${token}`), secrets)).toBe(false);
    }
  });
});
