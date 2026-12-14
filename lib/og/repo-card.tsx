import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { Locale } from "@/lib/i18n/config";
import { visualArabicWord } from "./arabic-shaping";

const OG_SIZE = { width: 1200, height: 630 };

type RepoCardOptions = {
  /** Repository-style slug shown after the owner, e.g. "skills". */
  repo: string;
  title: string;
  description: string;
  locale?: Locale;
};

const BG = "#0a0b10";
const PANEL = "#11141b";
const BORDER = "#2a313c";
const TEXT = "#e6edf3";
const MUTED = "#9aa6b2";
const LINK = "#58a6ff";
const ACCENT = "#2dd4bf";

const LABELS: Record<Locale, { visibility: string; name: string }> = {
  en: { visibility: "Public", name: "Mouaz Naji" },
  sv: { visibility: "Offentligt", name: "Mouaz Naji" },
  ar: { visibility: "عام", name: "معاذ ناجي" },
};

// The image renderer has no Latin fallback that draws Arabic, so Arabic cards
// load IBM Plex Sans Arabic (SIL Open Font License, see fonts/OFL.txt). The
// images are generated at build time, so visitors never download it.
async function arabicFonts() {
  const dir = join(process.cwd(), "lib/og/fonts");
  const [regular, bold] = await Promise.all([
    readFile(join(dir, "IBMPlexSansArabic-Regular.ttf")),
    readFile(join(dir, "IBMPlexSansArabic-Bold.ttf")),
  ]);
  return [
    { name: "IBM Plex Sans Arabic", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "IBM Plex Sans Arabic", data: bold, weight: 700 as const, style: "normal" as const },
  ];
}

/**
 * The renderer lays text out left to right. Each word is joined and put in
 * drawing order in advance (see arabic-shaping.ts) and becomes its own box in
 * a reversed, wrapping row, so lines read and wrap from the right.
 */
function RightToLeft({ text, gap }: { text: string; gap: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "row-reverse", flexWrap: "wrap", columnGap: gap }}>
      {text.split(/\s+/).filter(Boolean).map((word, index) => (
        <span key={index}>{visualArabicWord(word)}</span>
      ))}
    </div>
  );
}

/** A share image in the site's GitHub repository style. */
export async function renderRepoCard({ repo, title, description, locale = "en" }: RepoCardOptions) {
  const logo = await readFile(join(process.cwd(), "public/brand/icon-192.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const rtl = locale === "ar";
  const labels = LABELS[locale];
  const fonts = rtl ? await arabicFonts() : undefined;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: BG,
          padding: 48,
          ...(rtl ? { fontFamily: "IBM Plex Sans Arabic" } : {}),
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            background: PANEL,
            border: `2px solid ${BORDER}`,
            borderRadius: 24,
            padding: "48px 56px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoSrc} width={64} height={64} alt="" style={{ borderRadius: 12 }} />
            <div style={{ display: "flex", fontSize: 36, color: LINK }}>
              <span>Mouaz7</span>
              <span style={{ color: MUTED, margin: "0 12px" }}>/</span>
              <span style={{ fontWeight: 700 }}>{repo}</span>
            </div>
            <div
              style={{
                display: "flex",
                border: `2px solid ${BORDER}`,
                borderRadius: 999,
                padding: "4px 16px",
                fontSize: 22,
                color: MUTED,
              }}
            >
              {rtl ? visualArabicWord(labels.visibility) : labels.visibility}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 20,
              ...(rtl ? { alignItems: "flex-end" } : {}),
            }}
          >
            <div style={{ display: "flex", fontSize: 68, fontWeight: 700, color: TEXT, lineHeight: 1.1 }}>
              {rtl ? <RightToLeft text={title} gap={18} /> : title}
            </div>
            <div style={{ display: "flex", fontSize: 30, color: MUTED, lineHeight: 1.4 }}>
              {rtl ? <RightToLeft text={description} gap={9} /> : description}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 24, color: MUTED }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 16, height: 16, borderRadius: 999, background: ACCENT }} />
              <span>main</span>
            </div>
            {rtl ? <RightToLeft text={labels.name} gap={8} /> : <span>{labels.name}</span>}
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, ...(fonts ? { fonts } : {}) },
  );
}
