/**
 * @jest-environment node
 */

jest.mock("server-only", () => ({}));
jest.mock("@/lib/backend/supabaseClient", () => ({
  supabase: { from: jest.fn() },
}));

import { supabase } from "@/lib/backend/supabaseClient";
import {
  getContentTranslations,
  translatedFields,
} from "@/lib/i18n/content-translations.server";

function mockTranslations(rows: unknown[]) {
  const query = { select: jest.fn(), eq: jest.fn(), in: jest.fn() };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.in.mockResolvedValue({ data: rows, error: null });
  (supabase.from as jest.Mock).mockReturnValue(query);
}

describe("translatedFields", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns only non-blank string translations", async () => {
    mockTranslations([{
      entity_type: "project",
      entity_id: "p1",
      fields: {
        title: "Projekt",
        description: "",
        details: "   ",
        icon_alt: { text: "nested" },
        label: 42,
        blurb: null,
      },
    }]);

    const translated = translatedFields(
      await getContentTranslations("sv", ["project"]),
      "project",
      "p1",
    );

    expect(translated).toEqual({ title: "Projekt" });
    // A blank or non-string translation falls back to the source text.
    expect(translated.description ?? "Source").toBe("Source");
    expect(translated.icon_alt ?? "Source").toBe("Source");
  });

  it("treats a row whose fields are not an object as untranslated", async () => {
    mockTranslations([{ entity_type: "project", entity_id: "p2", fields: ["title"] }]);

    expect(translatedFields(await getContentTranslations("ar", ["project"]), "project", "p2")).toEqual({});
  });

  it("has no translations for English", async () => {
    expect(translatedFields(await getContentTranslations("en", ["project"]), "project", "p1")).toEqual({});
    expect(supabase.from).not.toHaveBeenCalled();
  });
});
