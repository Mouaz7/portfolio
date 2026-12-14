import "server-only";

import { supabase } from "@/lib/backend/supabaseClient";
import type { Locale } from "./config";

type StoredTranslationFields = Readonly<Record<string, unknown>>;
type ContentTranslationMap = Map<string, StoredTranslationFields>;

/**
 * The translated fields of one row that can be shown: non-blank strings
 * only. An empty "" or whitespace translation, a number or an object reads as
 * missing, so `translated.title ?? fallback` falls back to the source text
 * instead of rendering a blank or "[object Object]".
 */
export type TranslatedFields = Readonly<Partial<Record<string, string>>>;

const MISSING_TABLE_CODES = new Set(["42P01", "PGRST205"]);

function translationKey(entityType: string, entityId: string): string {
  return `${entityType}:${entityId}`;
}

export async function getContentTranslations(
  locale: Locale,
  entityTypes: string[],
): Promise<ContentTranslationMap> {
  if (locale === "en" || entityTypes.length === 0) return new Map();

  const { data, error } = await supabase
    .from("content_translation")
    .select("entity_type,entity_id,fields")
    .eq("locale", locale)
    .in("entity_type", entityTypes);

  if (error) {
    // Deployments remain functional while the additive migration rolls out,
    // but any other failure must propagate so callers never cache a result
    // that silently dropped every translation.
    if (error.code && MISSING_TABLE_CODES.has(error.code)) return new Map();
    throw error;
  }

  return new Map(
    (data ?? []).map((row) => [
      translationKey(row.entity_type, row.entity_id),
      row.fields && typeof row.fields === "object" && !Array.isArray(row.fields)
        ? row.fields
        : {},
    ]),
  );
}

export function translatedFields(
  translations: ContentTranslationMap,
  entityType: string,
  entityId: unknown,
): TranslatedFields {
  const fields = translations.get(translationKey(entityType, String(entityId))) ?? {};
  return Object.fromEntries(
    Object.entries(fields).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].trim() !== "",
    ),
  );
}
