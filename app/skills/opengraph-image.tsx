import { OG_SIZE, renderRepoCard } from "@/lib/og/repo-card";

export const alt = "Mouaz Naji: Skills";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderRepoCard({
    repo: "skills",
    title: "Skills",
    description: "Frontend, backend, mobile, databases, DevOps and the tools I use in real projects.",
  });
}
