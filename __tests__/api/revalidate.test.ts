/**
 * @jest-environment node
 */

import { POST } from "@/app/api/internal/revalidate/route";
import { revalidateTag } from "next/cache";

jest.mock("next/cache", () => ({
  revalidateTag: jest.fn(),
}));

describe("internal cache revalidation", () => {
  const originalSecret = process.env.REVALIDATE_SECRET;

  beforeEach(() => {
    process.env.REVALIDATE_SECRET = "test-revalidation-secret";
    jest.clearAllMocks();
  });

  afterAll(() => {
    if (originalSecret === undefined) {
      delete process.env.REVALIDATE_SECRET;
    } else {
      process.env.REVALIDATE_SECRET = originalSecret;
    }
  });

  it("rejects requests without the secret", async () => {
    const response = await POST(
      new Request("http://localhost/api/internal/revalidate", {
        method: "POST",
        body: JSON.stringify({ tags: ["projects"] }),
      }),
    );

    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it.each([
    "Basic test-revalidation-secret",
    "Bearer",
    "Bearer  test-revalidation-secret",
    "Bearer test-revalidation-secret extra",
    "Bearer test-revalidation-secret-with-extra-data",
  ])("rejects malformed or unequal authorization: %s", async (authorization) => {
    const response = await POST(
      new Request("http://localhost/api/internal/revalidate", {
        method: "POST",
        headers: { Authorization: authorization },
        body: JSON.stringify({ tags: ["projects"] }),
      }),
    );

    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("accepts a case-insensitive Bearer scheme with the exact token", async () => {
    const response = await POST(
      new Request("http://localhost/api/internal/revalidate", {
        method: "POST",
        headers: { Authorization: "bearer test-revalidation-secret" },
        body: JSON.stringify({ tags: ["skills"] }),
      }),
    );

    expect(response.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith("skills", "max");
  });

  it("revalidates only approved tags", async () => {
    const response = await POST(
      new Request("http://localhost/api/internal/revalidate", {
        method: "POST",
        headers: { Authorization: "Bearer test-revalidation-secret" },
        body: JSON.stringify({ tags: ["projects", "home-content", "unknown"] }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ revalidated: ["projects", "home-content"] });
    expect(revalidateTag).toHaveBeenNthCalledWith(1, "projects", "max");
    expect(revalidateTag).toHaveBeenNthCalledWith(2, "home-content", "max");
  });

  it("bounds authenticated JSON bodies", async () => {
    const response = await POST(
      new Request("http://localhost/api/internal/revalidate", {
        method: "POST",
        headers: {
          Authorization: "Bearer test-revalidation-secret",
          "Content-Type": "application/json",
          "Content-Length": String(64 * 1024 + 1),
        },
        body: "{}",
      }),
    );

    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toMatchObject({ code: "body_too_large" });
    expect(revalidateTag).not.toHaveBeenCalled();
  });
  describe("Supabase Database Webhook payloads", () => {
    function webhook(payload: Record<string, unknown>) {
      return POST(
        new Request("http://localhost/api/internal/revalidate", {
          method: "POST",
          headers: {
            Authorization: "Bearer test-revalidation-secret",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }),
      );
    }

    it.each([
      ["project", "projects"],
      ["skill", "skills"],
      ["skill_category", "skills"],
      ["journey_item", "journey"],
      ["contact_social", "contact"],
      ["home_role", "home-content"],
      ["home_capability", "home-content"],
      ["site_profile", "home-content"],
    ])("expires the %s table's tag immediately", async (table, tag) => {
      const response = await webhook({
        type: "UPDATE",
        table,
        schema: "public",
        record: { id: "row-1" },
        old_record: { id: "row-1" },
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ revalidated: [tag] });
      expect(revalidateTag).toHaveBeenCalledTimes(1);
      expect(revalidateTag).toHaveBeenCalledWith(tag, { expire: 0 });
    });

    it.each([
      ["project", "projects"],
      ["skill_category", "skills"],
      ["journey_item", "journey"],
      ["home_role", "home-content"],
      ["home_capability", "home-content"],
      ["site_profile", "home-content"],
    ])("maps a %s translation insert to its parent's tag", async (entityType, tag) => {
      const response = await webhook({
        type: "INSERT",
        table: "content_translation",
        schema: "public",
        record: { entity_type: entityType, entity_id: "1", locale: "sv" },
        old_record: null,
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ revalidated: [tag] });
      expect(revalidateTag).toHaveBeenCalledWith(tag, { expire: 0 });
    });

    it("uses old_record for a translation delete", async () => {
      const response = await webhook({
        type: "DELETE",
        table: "content_translation",
        schema: "public",
        record: null,
        old_record: { entity_type: "journey_item", entity_id: "1", locale: "ar" },
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ revalidated: ["journey"] });
      expect(revalidateTag).toHaveBeenCalledWith("journey", { expire: 0 });
    });

    it("invalidates both areas when a translation moves between entity types", async () => {
      const response = await webhook({
        type: "UPDATE",
        table: "content_translation",
        schema: "public",
        record: { entity_type: "project" },
        old_record: { entity_type: "home_role" },
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({
        revalidated: ["projects", "home-content"],
      });
    });

    it.each([
      [{ type: "UPDATE", table: "contact_submission", schema: "public", record: {} }],
      [{ type: "UPDATE", table: "toString", schema: "public", record: {} }],
      [{ type: "UPDATE", table: "project", schema: "storage", record: {} }],
      [{ type: "TRUNCATE", table: "project", schema: "public", record: null }],
      [{ table: "project", schema: "public", record: {} }],
      [{ type: "INSERT", table: "content_translation", schema: "public", record: { entity_type: "skill" } }],
      [{ type: "DELETE", table: "content_translation", schema: "public", record: null, old_record: null }],
    ])("rejects an unsupported webhook payload %#", async (payload) => {
      const response = await webhook(payload);

      expect(response.status).toBe(400);
      expect(revalidateTag).not.toHaveBeenCalled();
    });

    it("still requires the bearer secret", async () => {
      const response = await POST(
        new Request("http://localhost/api/internal/revalidate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "UPDATE", table: "project", schema: "public" }),
        }),
      );

      expect(response.status).toBe(401);
      expect(revalidateTag).not.toHaveBeenCalled();
    });

    it("accepts a full row larger than the old 4 KB limit", async () => {
      const response = await webhook({
        type: "UPDATE",
        table: "content_translation",
        schema: "public",
        record: { entity_type: "project", fields: { description: "x".repeat(20_000) } },
        old_record: { entity_type: "project", fields: { description: "y".repeat(20_000) } },
      });

      expect(response.status).toBe(200);
    });
  });
});
