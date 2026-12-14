import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

type RepoCardOptions = {
  /** Repository-style slug shown after the owner, e.g. "skills". */
  repo: string;
  title: string;
  description: string;
};

const BG = "#0a0b10";
const PANEL = "#11141b";
const BORDER = "#2a313c";
const TEXT = "#e6edf3";
const MUTED = "#9aa6b2";
const LINK = "#58a6ff";
const ACCENT = "#2dd4bf";

/** A share image in the site's GitHub repository style. */
export async function renderRepoCard({ repo, title, description }: RepoCardOptions) {
  const logo = await readFile(join(process.cwd(), "public/brand/icon-192.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: BG, padding: 48 }}>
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
              Public
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ fontSize: 68, fontWeight: 700, color: TEXT, lineHeight: 1.1 }}>{title}</div>
            <div style={{ fontSize: 30, color: MUTED, lineHeight: 1.4 }}>{description}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 24, color: MUTED }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 16, height: 16, borderRadius: 999, background: ACCENT }} />
              <span>main</span>
            </div>
            <span>Mouaz Naji</span>
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
