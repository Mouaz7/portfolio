import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { CACHE_TAGS } from "@/lib/cache";
import { hasValidBearerSecret } from "@/lib/security/bearer-secret.server";
import {
  readLimitedJson,
  RequestBodyError,
} from "@/lib/security/read-limited-json.server";

const ALLOWED_TAGS = new Set<string>(Object.values(CACHE_TAGS));

// Supabase Database Webhooks post `{ type, table, schema, record, old_record }`.
// Each content table maps to the cache tag of the area that renders it.
const TABLE_TAGS: Readonly<Record<string, string>> = {
  project: CACHE_TAGS.projects,
  skill: CACHE_TAGS.skills,
  skill_category: CACHE_TAGS.skills,
  journey_item: CACHE_TAGS.journey,
  contact_social: CACHE_TAGS.contact,
  home_role: CACHE_TAGS.homeContent,
  home_capability: CACHE_TAGS.homeContent,
  site_profile: CACHE_TAGS.homeContent,
};

// content_translation rows belong to the area of their parent entity.
const TRANSLATION_ENTITY_TAGS: Readonly<Record<string, string>> = {
  project: CACHE_TAGS.projects,
  skill_category: CACHE_TAGS.skills,
  journey_item: CACHE_TAGS.journey,
  home_role: CACHE_TAGS.homeContent,
  home_capability: CACHE_TAGS.homeContent,
  site_profile: CACHE_TAGS.homeContent,
};

// Webhook bodies carry the full row before and after the change, and a
// translated description can be several kilobytes on its own.
const MAX_BODY_BYTES = 64 * 1024;

const WEBHOOK_EVENT_TYPES = new Set(["INSERT", "UPDATE", "DELETE"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function lookup(map: Readonly<Record<string, string>>, key: unknown): string | null {
  return typeof key === "string" && Object.hasOwn(map, key) ? map[key] : null;
}

function webhookTags(body: Record<string, unknown>): string[] {
  if (typeof body.type !== "string" || !WEBHOOK_EVENT_TYPES.has(body.type)) return [];
  if (body.schema !== undefined && body.schema !== "public") return [];

  if (body.table === "content_translation") {
    // DELETE events carry only old_record; an UPDATE may move a row between
    // entity types, so both sides are invalidated.
    const entityTypes = [body.record, body.old_record]
      .filter(isRecord)
      .map((row) => row.entity_type);
    const tags = entityTypes
      .map((entityType) => lookup(TRANSLATION_ENTITY_TAGS, entityType))
      .filter((tag): tag is string => tag !== null);
    return [...new Set(tags)];
  }

  const tag = lookup(TABLE_TAGS, body.table);
  return tag ? [tag] : [];
}

export async function POST(request: Request) {
  if (!hasValidBearerSecret(request, [process.env.REVALIDATE_SECRET])) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await readLimitedJson(request, MAX_BODY_BYTES);
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return NextResponse.json(
        { error: "invalid body", code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  if (body.tags === undefined && body.table !== undefined) {
    const tags = webhookTags(body);
    if (tags.length === 0) {
      return NextResponse.json({ error: "unsupported table" }, { status: 400 });
    }
    // A webhook fires right after a Studio edit, so the edited data must not
    // be served stale even once: expire it now instead of stale-while-revalidate.
    tags.forEach((tag) => revalidateTag(tag, { expire: 0 }));
    return NextResponse.json({ revalidated: tags });
  }

  const requestedTags: unknown[] = Array.isArray(body.tags) ? body.tags : [];
  const tags = requestedTags.filter(
    (tag: unknown): tag is string => typeof tag === "string" && ALLOWED_TAGS.has(tag),
  );

  if (tags.length === 0) {
    return NextResponse.json({ error: "invalid tags" }, { status: 400 });
  }

  tags.forEach((tag) => revalidateTag(tag, "max"));
  return NextResponse.json({ revalidated: tags });
}
