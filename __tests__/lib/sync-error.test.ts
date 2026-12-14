import { describeSyncError } from "@/lib/projects/sync-error";

describe("describeSyncError", () => {
  it("keeps the name and message of a GitHub request error", () => {
    expect(describeSyncError(new Error("GitHub request failed (403) for https://api.github.com/users/x/repos")))
      .toEqual({
        code: "Error",
        message: "GitHub request failed (403) for https://api.github.com/users/x/repos",
      });
  });

  it("reads the code, message and details of a Supabase error object", () => {
    expect(describeSyncError({
      code: "42501",
      message: "permission denied for function sync_github_projects",
      details: "role anon",
      hint: null,
    })).toEqual({
      code: "42501",
      message: "permission denied for function sync_github_projects: role anon",
    });
  });

  it("masks token-like text and shortens long messages", () => {
    const token = `ghp_${"a".repeat(36)}`;
    const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl";
    const result = describeSyncError(new Error(`Bearer ${token} and ${jwt} ${"x".repeat(1000)}`));

    expect(result.message).not.toContain(token);
    expect(result.message).not.toContain(jwt);
    expect(result.message).toContain("[redacted]");
    expect(result.message.length).toBeLessThanOrEqual(300);
  });

  it("describes values that are not errors", () => {
    expect(describeSyncError("network down")).toEqual({ code: "unknown_error", message: "network down" });
    expect(describeSyncError(undefined)).toEqual({ code: "unknown_error", message: "" });
    expect(describeSyncError({})).toEqual({ code: "unknown_error", message: "" });
  });
});
