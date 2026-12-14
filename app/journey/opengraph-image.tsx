import { OG_SIZE, renderRepoCard } from "@/lib/og/repo-card";

export const alt = "Mouaz Naji: Journey";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderRepoCard({
    repo: "journey",
    title: "Journey",
    description: "B.Sc. and M.Sc. in Software Engineering at BTH, full-stack internships at Softhouse and teaching C++.",
  });
}
