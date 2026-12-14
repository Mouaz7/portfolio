import { OG_SIZE, renderRepoCard } from "@/lib/og/repo-card";

export const alt = "Mouaz Naji: Projects";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderRepoCard({
    repo: "projects",
    title: "Projects",
    description: "Web and mobile apps, build tooling and systems work, with links to GitHub.",
  });
}
